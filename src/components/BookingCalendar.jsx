import React, { useMemo, useState } from "react";
import { isWorkingDay, isDateBlocked, BOOKING_WINDOW_DAYS } from "../../shared/bookingConfig.js";

const WEEKDAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
const MONTHS = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"
];

function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function BookingCalendar({ selectedDate, onSelectDate }) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const maxSelectable = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + BOOKING_WINDOW_DAYS);
    return d;
  }, [today]);

  const [viewMonth, setViewMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    // getDay(): 0=Sun..6=Sat -> convert to Mon-first index
    const leadingBlanks = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const items = [];
    for (let i = 0; i < leadingBlanks; i++) items.push(null);
    for (let day = 1; day <= daysInMonth; day++) items.push(new Date(year, month, day));
    return items;
  }, [viewMonth]);

  const canGoPrev = viewMonth.getFullYear() > today.getFullYear() || viewMonth.getMonth() > today.getMonth();
  const canGoNext =
    new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1) <=
    new Date(maxSelectable.getFullYear(), maxSelectable.getMonth(), 1);

  return (
    <div>
      <div className="calendar-nav">
        <button
          type="button"
          className="nav-btn"
          aria-label="Mese precedente"
          disabled={!canGoPrev}
          onClick={() => setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
        >
          ‹
        </button>
        <span className="month-label">
          {MONTHS[viewMonth.getMonth()]} {viewMonth.getFullYear()}
        </span>
        <button
          type="button"
          className="nav-btn"
          aria-label="Mese successivo"
          disabled={!canGoNext}
          onClick={() => setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
        >
          ›
        </button>
      </div>

      <div className="weekday-row">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="day-grid">
        {cells.map((date, idx) => {
          if (!date) return <button className="day-cell empty" key={`empty-${idx}`} disabled />;

          const dateStr = toDateStr(date);
          const isPast = startOfDay(date) < today;
          const isTooFar = startOfDay(date) > maxSelectable;
          const disabled = isPast || isTooFar || !isWorkingDay(dateStr) || isDateBlocked(dateStr);
          const isToday = toDateStr(date) === toDateStr(today);
          const isSelected = dateStr === selectedDate;

          return (
            <button
              key={dateStr}
              type="button"
              className={`day-cell ${isSelected ? "selected" : ""} ${isToday ? "today" : ""}`}
              disabled={disabled}
              onClick={() => onSelectDate(dateStr)}
              aria-pressed={isSelected}
              aria-label={dateStr}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
