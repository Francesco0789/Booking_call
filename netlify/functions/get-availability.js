import { getPool, ensureSchema } from "./_lib/db.js";
import {
  generateSlotsForDate,
  isWorkingDay,
  isDateBlocked,
  addMinutesToTime,
  rangesOverlap,
  ALLOWED_DURATIONS,
  MIN_NOTICE_MINUTES,
  BOOKING_WINDOW_DAYS
} from "../../shared/bookingConfig.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  };
}

export async function handler(event) {
  if (event.httpMethod !== "GET") {
    return jsonResponse(405, { error: "Metodo non consentito." });
  }

  const date = event.queryStringParameters?.date;
  const durationRaw = event.queryStringParameters?.duration;
  const duration = Number(durationRaw);

  if (!date || !DATE_RE.test(date)) {
    return jsonResponse(400, { error: "Parametro 'date' mancante o non valido (YYYY-MM-DD)." });
  }
  if (!durationRaw || !ALLOWED_DURATIONS.includes(duration)) {
    return jsonResponse(400, {
      error: `Parametro 'duration' mancante o non valido. Valori ammessi: ${ALLOWED_DURATIONS.join(", ")}.`
    });
  }

  const today = new Date();
  const requested = new Date(`${date}T00:00:00`);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + BOOKING_WINDOW_DAYS);

  if (requested < new Date(today.toDateString()) || requested > maxDate) {
    return jsonResponse(200, { date, duration, slots: [] });
  }

  if (!isWorkingDay(date) || isDateBlocked(date)) {
    return jsonResponse(200, { date, duration, slots: [] });
  }

  const allSlots = generateSlotsForDate(date, duration);
  if (allSlots.length === 0) {
    return jsonResponse(200, { date, duration, slots: [] });
  }

  try {
    await ensureSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT to_char(start_time, 'HH24:MI') AS start_time,
              to_char(end_time, 'HH24:MI') AS end_time
       FROM bookings
       WHERE date = $1 AND status = 'CONFIRMED'`,
      [date]
    );
    const existingBookings = rows.map((r) => ({ start: r.start_time, end: r.end_time }));

    const now = new Date();
    const isToday = date === now.toISOString().slice(0, 10);

    const availableSlots = allSlots.filter((slot) => {
      const slotEnd = addMinutesToTime(slot, duration);

      // Uno slot è occupato se si sovrappone a QUALSIASI prenotazione
      // esistente, indipendentemente dalla durata di quest'ultima.
      const overlaps = existingBookings.some((b) => rangesOverlap(slot, slotEnd, b.start, b.end));
      if (overlaps) return false;

      if (isToday) {
        const [h, m] = slot.split(":").map(Number);
        const slotDate = new Date(now);
        slotDate.setHours(h, m, 0, 0);
        const diffMinutes = (slotDate.getTime() - now.getTime()) / 60000;
        if (diffMinutes < MIN_NOTICE_MINUTES) return false;
      }
      return true;
    });

    return jsonResponse(200, { date, duration, slots: availableSlots });
  } catch (err) {
    const isConfigError = /DATABASE_URL/.test(err.message || "");
    console.error(
      isConfigError
        ? "[get-availability] DATABASE_URL non configurata su Netlify."
        : "[get-availability] errore imprevisto:",
      err
    );
    return jsonResponse(500, {
      error: isConfigError
        ? "Configurazione del server incompleta (database non collegato)."
        : "Errore nel recupero della disponibilità."
    });
  }
}
