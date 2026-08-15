import React from "react";

function formatDateLabel(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export default function SuccessScreen({ booking, email, onReset }) {
  return (
    <div className="success-screen">
      <div className="success-badge">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <path d="M4 12.5L9.5 18L20 6" stroke="#4fbf8f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2>Prenotazione confermata!</h2>
      <p>Abbiamo inviato una conferma all'indirizzo email indicato{email ? ` (${email})` : ""}.</p>

      {booking && (
        <div className="success-details">
          <div className="summary-list">
            <div className="summary-row">
              <span className="k">Data</span>
              <span className="v" style={{ textTransform: "capitalize" }}>{formatDateLabel(booking.date)}</span>
            </div>
            <div className="summary-row">
              <span className="k">Orario</span>
              <span className="v mono">{booking.start_time} - {booking.end_time}</span>
            </div>
            <div className="summary-row">
              <span className="k">Durata</span>
              <span className="v">{booking.duration} minuti</span>
            </div>
          </div>
        </div>
      )}

      <button type="button" className="btn btn-ghost" style={{ marginTop: 26 }} onClick={onReset}>
        Prenota un'altra consulenza
      </button>
    </div>
  );
}
