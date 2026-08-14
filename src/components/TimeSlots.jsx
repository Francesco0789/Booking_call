import React from "react";

function formatDateLabel(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return date.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
}

export default function TimeSlots({ date, slots, loading, error, selectedTime, onSelectTime }) {
  return (
    <div>
      <div className="selected-date-banner">📅 {formatDateLabel(date)}</div>

      {loading && <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Caricamento slot disponibili…</p>}

      {!loading && error && (
        <div className="form-alert">{error}</div>
      )}

      {!loading && !error && slots.length === 0 && (
        <div className="empty-state">
          Nessuno slot disponibile per questa data.
          <br />
          Prova a scegliere un altro giorno dal calendario.
        </div>
      )}

      {!loading && !error && slots.length > 0 && (
        <div className="slot-grid">
          {slots.map((slot) => (
            <button
              key={slot}
              type="button"
              className={`slot-btn ${selectedTime === slot ? "selected" : ""}`}
              onClick={() => onSelectTime(slot)}
              aria-pressed={selectedTime === slot}
            >
              {slot}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
