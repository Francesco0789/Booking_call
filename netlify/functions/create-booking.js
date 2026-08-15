import { getPool, ensureSchema } from "./_lib/db.js";
import { validateBookingInput } from "./_lib/validate.js";
import { isRateLimited } from "./_lib/rateLimit.js";
import { sendClientConfirmationEmail, sendInternalNotificationEmail } from "./_lib/email.js";
import { addMinutesToTime, isWorkingDay, isDateBlocked, generateSlotsForDate } from "../../shared/bookingConfig.js";

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  };
}

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Metodo non consentito." });
  }

  const clientIp =
    event.headers["x-nf-client-connection-ip"] ||
    event.headers["client-ip"] ||
    "unknown";

  if (isRateLimited(clientIp)) {
    return jsonResponse(429, { error: "Troppe richieste. Riprova tra qualche minuto." });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(400, { error: "Payload non valido." });
  }

  const { valid, isBot, errors, data } = validateBookingInput(body);

  // Honeypot: rispondiamo con un finto "successo" per non far capire ai bot
  // che sono stati bloccati, senza scrivere nulla nel database.
  if (isBot) {
    return jsonResponse(200, { success: true, booking: { id: "ignored" } });
  }

  if (!valid) {
    return jsonResponse(400, { error: "Dati non validi.", details: errors });
  }

  const { name, surname, email, phone, company, message, date, time, duration } = data;

  // Ricontrollo lato server delle regole di disponibilità (mai fidarsi del frontend).
  if (!isWorkingDay(date) || isDateBlocked(date)) {
    return jsonResponse(400, { error: "La data selezionata non è disponibile." });
  }
  if (!generateSlotsForDate(date, duration).includes(time)) {
    return jsonResponse(400, { error: "L'orario selezionato non è valido per la durata scelta." });
  }
  const requestedDateTime = new Date(`${date}T${time}:00`);
  if (requestedDateTime.getTime() < Date.now()) {
    return jsonResponse(400, { error: "Non è possibile prenotare uno slot nel passato." });
  }

  const endTime = addMinutesToTime(time, duration);

  try {
    await ensureSchema();
    const pool = getPool();

    // Inserimento con controllo atomico a livello di database: il vincolo
    // EXCLUDE su bookings (vedi _lib/db.js) impedisce fisicamente a
    // Postgres di accettare due prenotazioni CONFERMATE che si sovrappongono
    // nello stesso giorno, indipendentemente dalla durata di ciascuna. Anche
    // con due richieste concorrenti sullo stesso slot, solo una va a buon fine.
    let insertResult;
    try {
      insertResult = await pool.query(
        `INSERT INTO bookings
          (name, surname, email, phone, company, message, date, start_time, end_time, duration, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'CONFIRMED')
         RETURNING id, name, surname, email, phone, company, message,
                   to_char(date, 'YYYY-MM-DD') AS date,
                   to_char(start_time, 'HH24:MI') AS start_time,
                   to_char(end_time, 'HH24:MI') AS end_time,
                   duration, status, created_at`,
        [name, surname, email, phone, company || null, message || null, date, time, endTime, duration]
      );
    } catch (dbErr) {
      // 23P01 = exclusion_violation (sovrapposizione con un'altra prenotazione confermata)
      if (dbErr.code === "23P01" || dbErr.code === "23505") {
        return jsonResponse(409, { error: "Questo orario non è più disponibile." });
      }
      throw dbErr;
    }

    if (insertResult.rowCount === 0) {
      return jsonResponse(409, { error: "Questo orario non è più disponibile." });
    }

    const booking = insertResult.rows[0];

    // Le email non devono mai far fallire una prenotazione già salvata:
    // eventuali errori vengono solo loggati.
    const [clientResult, internalResult] = await Promise.allSettled([
      sendClientConfirmationEmail(booking),
      sendInternalNotificationEmail(booking)
    ]);

    if (clientResult.status === "rejected") {
      console.error("[create-booking] invio email cliente fallito:", clientResult.reason);
    }
    if (internalResult.status === "rejected") {
      console.error("[create-booking] invio email interna fallita:", internalResult.reason);
    }

    return jsonResponse(200, {
      success: true,
      booking: {
        id: booking.id,
        date: booking.date,
        start_time: booking.start_time,
        end_time: booking.end_time,
        duration: booking.duration
      }
    });
  } catch (err) {
    const isConfigError = /DATABASE_URL/.test(err.message || "");
    console.error(
      isConfigError
        ? "[create-booking] DATABASE_URL non configurata su Netlify."
        : "[create-booking] errore:",
      err
    );
    return jsonResponse(500, {
      error: isConfigError
        ? "Configurazione del server incompleta (database non collegato)."
        : "Errore durante la creazione della prenotazione."
    });
  }
}
