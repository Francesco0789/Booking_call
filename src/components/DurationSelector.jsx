import React from "react";
import { ALLOWED_DURATIONS } from "../../shared/bookingConfig.js";

export default function DurationSelector({ selectedDuration, onSelectDuration }) {
  return (
    <div className="duration-grid">
      {ALLOWED_DURATIONS.map((d) => (
        <button
          key={d}
          type="button"
          className={`duration-card ${selectedDuration === d ? "selected" : ""}`}
          onClick={() => onSelectDuration(d)}
          aria-pressed={selectedDuration === d}
        >
          <span className="duration-value">{d}</span>
          <span className="duration-unit">minuti</span>
        </button>
      ))}
    </div>
  );
}
