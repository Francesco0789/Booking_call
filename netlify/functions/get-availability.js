import { getPool, ensureSchema } from "./_lib/db.js";
import {
  generateSlotsForDate,
  isWorkingDay,
  isDateBlocked,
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

  if (!date || !DATE_RE.test(date)) {
    return jsonResponse(400, { error: "Parametro 'date' mancante o non valido (YYYY-MM-DD)." });
  }

  const today = new Date();
  const requested = new Date(`${date}T00:00:00`);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + BOOKING_WINDOW_DAYS);

  if (requested < new Date(today.toDateString()) || requested > maxDate) {
    return jsonResponse(200, { date, slots: [] });
  }

  if (!isWorkingDay(date) || isDateBlocked(date)) {
    return jsonResponse(200, { date, slots: [] });
  }

  const allSlots = generateSlotsForDate(date);
  if (allSlots.length === 0) {
    return jsonResponse(200, { date, slots: [] });
  }

    try {
        console.log("[1] Inizio database");

        await ensureSchema();
        console.log("[2] ensureSchema OK");

        const pool = getPool();
        console.log("[3] getPool OK");

        const { rows } = await pool.query(
            `SELECT start_time FROM bookings WHERE date = $1 AND status = 'CONFIRMED'`,
            [date]
        );

        console.log("[4] SELECT OK");
        console.log("[4] rows:", rows);

        const taken = new Set(
            rows.map((r) => String(r.start_time).slice(0, 5))
        );

        console.log("[5] taken:", [...taken]);

        const now = new Date();
        const isToday = date === now.toISOString().slice(0, 10);

        console.log("[6] isToday:", isToday);

        const availableSlots = allSlots.filter((slot) => {
            if (taken.has(slot)) return false;

            if (isToday) {
                const [h, m] = slot.split(":").map(Number);
                const slotDate = new Date(now);
                slotDate.setHours(h, m, 0, 0);

                const diffMinutes =
                    (slotDate.getTime() - now.getTime()) / 60000;

                if (diffMinutes < MIN_NOTICE_MINUTES) return false;
            }

            return true;
        });

        console.log("[7] availableSlots:", availableSlots);

        return jsonResponse(200, {
            date,
            slots: availableSlots
        });

    } catch (err) {
        console.error("[ERROR] get-availability:", err);

        return jsonResponse(500, {
            error: "Errore nel recupero della disponibilità.",
            details: err?.message || String(err)
        });
    }
}
