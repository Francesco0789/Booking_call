/**
 * Invio email tramite l'API HTTP di Resend (https://resend.com).
 * Nessuna SDK aggiuntiva: una singola fetch, per restare leggeri.
 * Se preferisci un altro provider (Postmark, SendGrid, Mailgun...) basta
 * riscrivere la funzione sendEmail: il resto del sistema non cambia.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.EMAIL_API_KEY;
  const from = process.env.MAIL_FROM || "giordanosolution@gmail.com";

  if (!apiKey) {
    // Non blocchiamo mai la prenotazione per un problema di email.
    console.error("[email] EMAIL_API_KEY non configurata: email non inviata.", { to, subject });
    return { ok: false, skipped: true };
  }

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: `Giordano Solution <${from}>`,
        to: [to],
        subject,
        html
      })
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[email] invio fallito:", res.status, text);
      return { ok: false };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] errore di rete durante invio:", err);
    return { ok: false };
  }
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function emailShell(innerHtml) {
  const logoUrl = process.env.SITE_URL
    ? `${process.env.SITE_URL}/assets/logo/logo.png`
    : "/assets/logo/logo.png";

  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Giordano Solution</title>
</head>
<body style="margin:0;padding:0;background-color:#0b0e14;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0b0e14;padding:32px 0;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" style="max-width:560px;background-color:#12161f;border-radius:12px;overflow:hidden;border:1px solid #1f2530;">
        <tr>
          <td style="padding:22px 32px;background-color:#0d1117;text-align:center;">
            <table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-block;background-color:#ffffff;border-radius:8px;padding:10px 16px;">
              <tr>
                <td>
                  <img src="${logoUrl}" alt="Giordano Solution" height="34" style="height:34px;max-width:240px;object-fit:contain;display:block;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;color:#e6e9ef;font-size:15px;line-height:1.6;">
            ${innerHtml}
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px;background-color:#0d1117;text-align:center;color:#8a92a3;font-size:12px;line-height:1.6;">
            <strong style="color:#c9cedb;">Giordano Solution</strong><br/>
            Software • Digital Transformation • Industry 4.0<br/>
            <a href="mailto:giordanosolution@gmail.com" style="color:#4f8cff;text-decoration:none;">giordanosolution@gmail.com</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

export async function sendClientConfirmationEmail(booking) {
  const { name, surname, email, company, message, date, start_time, end_time, duration } = booking;

  const inner = `
    <h1 style="margin:0 0 16px;font-size:20px;color:#ffffff;">Prenotazione confermata</h1>
    <p style="margin:0 0 16px;">Ciao <strong>${escapeHtml(name)}</strong>,</p>
    <p style="margin:0 0 20px;">la tua consulenza con <strong>Giordano Solution</strong> è stata prenotata con successo.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#171c27;border-radius:8px;margin-bottom:20px;">
      <tr><td style="padding:14px 18px;border-bottom:1px solid #232a38;color:#8a92a3;font-size:13px;">Data</td><td style="padding:14px 18px;border-bottom:1px solid #232a38;text-align:right;font-weight:bold;">${escapeHtml(date)}</td></tr>
      <tr><td style="padding:14px 18px;border-bottom:1px solid #232a38;color:#8a92a3;font-size:13px;">Ora</td><td style="padding:14px 18px;border-bottom:1px solid #232a38;text-align:right;font-weight:bold;">${escapeHtml(start_time)} - ${escapeHtml(end_time)}</td></tr>
      <tr><td style="padding:14px 18px;${company || message ? "border-bottom:1px solid #232a38;" : ""}color:#8a92a3;font-size:13px;">Durata</td><td style="padding:14px 18px;${company || message ? "border-bottom:1px solid #232a38;" : ""}text-align:right;font-weight:bold;">${duration} minuti</td></tr>
      ${company ? `<tr><td style="padding:14px 18px;${message ? "border-bottom:1px solid #232a38;" : ""}color:#8a92a3;font-size:13px;">Azienda</td><td style="padding:14px 18px;${message ? "border-bottom:1px solid #232a38;" : ""}text-align:right;font-weight:bold;">${escapeHtml(company)}</td></tr>` : ""}
      ${message ? `<tr><td style="padding:14px 18px;color:#8a92a3;font-size:13px;vertical-align:top;">Messaggio</td><td style="padding:14px 18px;text-align:right;">${escapeHtml(message)}</td></tr>` : ""}
    </table>
    <p style="margin:0;">Ti aspettiamo!</p>
    <p style="margin:16px 0 0;font-weight:bold;color:#ffffff;">Giordano Solution</p>
  `;

  return sendEmail({
    to: email,
    subject: "Conferma prenotazione consulenza – Giordano Solution",
    html: emailShell(inner)
  });
}

export async function sendInternalNotificationEmail(booking) {
  const { id, name, surname, email, phone, company, message, date, start_time, duration } = booking;
  const notifyTo = process.env.BOOKING_NOTIFICATION_EMAIL || "giordanosolution@gmail.com";

  const inner = `
    <h1 style="margin:0 0 16px;font-size:20px;color:#ffffff;">Nuova prenotazione consulenza</h1>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#171c27;border-radius:8px;">
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Nome</td><td style="padding:12px 18px;text-align:right;font-weight:bold;">${escapeHtml(name)} ${escapeHtml(surname)}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Email</td><td style="padding:12px 18px;text-align:right;">${escapeHtml(email)}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Telefono</td><td style="padding:12px 18px;text-align:right;">${escapeHtml(phone)}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Azienda</td><td style="padding:12px 18px;text-align:right;">${escapeHtml(company || "-")}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Data</td><td style="padding:12px 18px;text-align:right;font-weight:bold;">${escapeHtml(date)}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Ora</td><td style="padding:12px 18px;text-align:right;font-weight:bold;">${escapeHtml(start_time)}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">Durata</td><td style="padding:12px 18px;text-align:right;">${duration} minuti</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;vertical-align:top;">Messaggio</td><td style="padding:12px 18px;text-align:right;">${escapeHtml(message || "-")}</td></tr>
      <tr><td style="padding:12px 18px;color:#8a92a3;font-size:13px;">ID prenotazione</td><td style="padding:12px 18px;text-align:right;font-family:monospace;font-size:12px;">${escapeHtml(id)}</td></tr>
    </table>
  `;

  return sendEmail({
    to: notifyTo,
    subject: `Nuova prenotazione consulenza – ${name} ${surname} – ${date} ${start_time}`,
    html: emailShell(inner)
  });
}
