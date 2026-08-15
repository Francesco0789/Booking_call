import React from "react";
import { addMinutesToTime } from "../../shared/bookingConfig.js";

function formatDateLabel(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export default function BookingSummary({ date, time, duration, formData }) {
  const endTime = addMinutesToTime(time, duration);

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14, color: "var(--text-primary)" }}>
        Consulenza Giordano Solution
      </h3>
      <div className="summary-list">
        <div className="summary-row">
          <span className="k">Durata</span>
          <span className="v">{duration} minuti</span>
        </div>
        <div className="summary-row">
          <span className="k">Data</span>
          <span className="v" style={{ textTransform: "capitalize" }}>{formatDateLabel(date)}</span>
        </div>
        <div className="summary-row">
          <span className="k">Orario</span>
          <span className="v mono">{time} - {endTime}</span>
        </div>
        <div className="summary-row">
          <span className="k">Nome</span>
          <span className="v">{formData.name} {formData.surname}</span>
        </div>
        <div className="summary-row">
          <span className="k">Email</span>
          <span className="v">{formData.email}</span>
        </div>
        {formData.company && (
          <div className="summary-row">
            <span className="k">Azienda</span>
            <span className="v">{formData.company}</span>
          </div>
        )}
      </div>
    </div>
  );
}
