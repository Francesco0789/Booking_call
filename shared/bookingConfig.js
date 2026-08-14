/**
 * Configurazione centralizzata del sistema di booking.
 * Questo file è l'UNICA fonte di verità per durata consulenza,
 * orari di disponibilità e date bloccate.
 *
 * Viene importato sia dal frontend (src/) sia dalle Netlify Functions
 * (netlify/functions/), così non esiste alcun valore duplicato/hardcoded.
 */

// Durata di ogni consulenza, in minuti.
export const MEETING_DURATION = Number(
  (typeof process !== "undefined" && process.env && process.env.MEETING_DURATION) || 30
);

// Timezone di riferimento per tutti i calcoli di disponibilità.
export const TIMEZONE =
  (typeof process !== "undefined" && process.env && process.env.TIMEZONE) || "Europe/Rome";

// Orari di apertura settimanali. 0 = Domenica ... 6 = Sabato.
// Ogni giorno può avere 0 o più fasce orarie (formato 24h "HH:MM").
export const WEEKLY_AVAILABILITY = {
  0: [], // Domenica - non disponibile
  1: [{ start: "09:00", end: "18:00" }], // Lunedì
  2: [{ start: "09:00", end: "18:00" }], // Martedì
  3: [{ start: "09:00", end: "18:00" }], // Mercoledì
  4: [{ start: "09:00", end: "18:00" }], // Giovedì
  5: [{ start: "09:00", end: "18:00" }], // Venerdì
  6: [] // Sabato - non disponibile
};

// Date singole completamente bloccate (ferie, festività, ecc.)
// Formato: "YYYY-MM-DD"
export const BLOCKED_DATES = [
  // Esempio: "2026-12-25",
];

// Quanti giorni in avanti mostrare come prenotabili.
export const BOOKING_WINDOW_DAYS = 60;

// Minuti minimi di preavviso richiesti prima di uno slot (evita prenotazioni
// "last second" per lo stesso giorno).
export const MIN_NOTICE_MINUTES = 60;

/**
 * Genera gli slot di inizio disponibili (stringhe "HH:MM") per una data,
 * in base alla configurazione settimanale. Non tiene conto delle
 * prenotazioni già esistenti: quello è compito del chiamante
 * (get-availability.js incrocia questi slot con il DB).
 */
export function generateSlotsForDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  const dayOfWeek = date.getDay();
  const ranges = WEEKLY_AVAILABILITY[dayOfWeek] || [];

  if (BLOCKED_DATES.includes(dateStr)) return [];

  const slots = [];
  for (const range of ranges) {
    let [h, m] = range.start.split(":").map(Number);
    const [endH, endM] = range.end.split(":").map(Number);
    const startTotal = h * 60 + m;
    const endTotal = endH * 60 + endM;

    for (let t = startTotal; t + MEETING_DURATION <= endTotal; t += MEETING_DURATION) {
      const hh = String(Math.floor(t / 60)).padStart(2, "0");
      const mm = String(t % 60).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}

export function addMinutesToTime(timeStr, minutes) {
  const [h, m] = timeStr.split(":").map(Number);
  const total = h * 60 + m + minutes;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function isDateBlocked(dateStr) {
  return BLOCKED_DATES.includes(dateStr);
}

export function isWorkingDay(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  const dayOfWeek = date.getDay();
  return (WEEKLY_AVAILABILITY[dayOfWeek] || []).length > 0 && !isDateBlocked(dateStr);
}
