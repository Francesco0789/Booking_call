import { ALLOWED_DURATIONS } from "../../shared/bookingConfig.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s()-]{6,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export function validateBookingInput(body) {
  const errors = [];

  const name = String(body.name || "").trim();
  const surname = String(body.surname || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();
  const date = String(body.date || "").trim();
  const time = String(body.time || "").trim();
  const duration = Number(body.duration);
  const privacyAccepted = Boolean(body.privacyAccepted);

  if (!name || name.length > 100) errors.push("Nome non valido.");
  if (!surname || surname.length > 100) errors.push("Cognome non valido.");
  if (!EMAIL_RE.test(email)) errors.push("Email non valida.");
  if (!PHONE_RE.test(phone)) errors.push("Telefono non valido.");
  if (!DATE_RE.test(date)) errors.push("Data non valida.");
  if (!TIME_RE.test(time)) errors.push("Orario non valido.");
  if (!ALLOWED_DURATIONS.includes(duration)) errors.push("Durata non valida.");
  if (!privacyAccepted) errors.push("È necessario accettare il trattamento dei dati personali.");

  const company = String(body.company || "").trim().slice(0, 150);
  const message = String(body.message || "").trim().slice(0, 2000);

  // Honeypot: se compilato, è quasi certamente un bot. Non lo segnaliamo
  // come errore "visibile": il chiamante deciderà di ignorare silenziosamente.
  const honeypot = String(body.website || "").trim();

  return {
    valid: errors.length === 0 && !honeypot,
    isBot: Boolean(honeypot),
    errors,
    data: { name, surname, email, phone, company, message, date, time, duration }
  };
}
