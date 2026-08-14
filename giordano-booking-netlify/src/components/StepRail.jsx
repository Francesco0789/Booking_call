import React from "react";
import { MEETING_DURATION } from "../../shared/bookingConfig.js";

const STEPS = [
  { key: "date", label: "Data" },
  { key: "time", label: "Orario" },
  { key: "details", label: "I tuoi dati" },
  { key: "summary", label: "Riepilogo" },
  { key: "success", label: "Conferma" }
];

export default function StepRail({ currentIndex, selectedDate, selectedTime }) {
  return (
    <aside className="side-rail">
      <h3>Prenotazione</h3>
      <div className="rail-steps">
        {STEPS.map((step, i) => {
          const state = i < currentIndex ? "done" : i === currentIndex ? "active" : "";
          return (
            <div className={`rail-step ${state}`} key={step.key}>
              <div className="rail-step-track">
                <div className="rail-step-node">{i < currentIndex ? "✓" : i + 1}</div>
                {i < STEPS.length - 1 && <div className="rail-step-line" />}
              </div>
              <div className="rail-step-body">
                <div className="rail-step-label">{step.label}</div>
                {step.key === "date" && selectedDate && (
                  <div className="rail-step-meta">{selectedDate}</div>
                )}
                {step.key === "time" && selectedTime && (
                  <div className="rail-step-meta">{selectedTime}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rail-divider" />

      <div className="rail-fact">
        <span>Durata</span>
        <strong>{MEETING_DURATION} minuti</strong>
      </div>
      <div className="rail-fact">
        <span>Modalità</span>
        <strong>Videochiamata</strong>
      </div>
      <div className="rail-fact">
        <span>Costo</span>
        <strong>Gratuita</strong>
      </div>
    </aside>
  );
}
