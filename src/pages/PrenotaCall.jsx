import React, { useEffect, useState } from "react";
import StepRail from "../components/StepRail.jsx";
import DurationSelector from "../components/DurationSelector.jsx";
import BookingCalendar from "../components/BookingCalendar.jsx";
import TimeSlots from "../components/TimeSlots.jsx";
import BookingForm from "../components/BookingForm.jsx";
import BookingSummary from "../components/BookingSummary.jsx";
import SuccessScreen from "../components/SuccessScreen.jsx";
import { fetchAvailability, createBooking } from "../lib/api.js";
import "../styles/booking.css";

const STEP = { DURATION: 0, DATE: 1, TIME: 2, DETAILS: 3, SUMMARY: 4, SUCCESS: 5 };

const EMPTY_FORM = {
  name: "",
  surname: "",
  email: "",
  phone: "",
  company: "",
  message: "",
  privacyAccepted: false,
  website: "" // honeypot
};

function validateForm(formData) {
  const errors = {};
  if (!formData.name.trim()) errors.name = "Campo obbligatorio.";
  if (!formData.surname.trim()) errors.surname = "Campo obbligatorio.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = "Email non valida.";
  if (!/^[+\d][\d\s()-]{6,20}$/.test(formData.phone)) errors.phone = "Telefono non valido.";
  if (!formData.privacyAccepted) errors.privacyAccepted = "Necessario per procedere.";
  return errors;
}

export default function PrenotaCall() {
  const [step, setStep] = useState(STEP.DURATION);
  const [selectedDuration, setSelectedDuration] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (!selectedDate || !selectedDuration) return;
    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError(null);
    setSelectedTime(null);

    fetchAvailability(selectedDate, selectedDuration)
      .then((data) => {
        if (cancelled) return;
        setSlots(data.slots || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setSlotsError(err.message || "Non è stato possibile caricare gli slot disponibili. Riprova.");
      })
      .finally(() => {
        if (!cancelled) setSlotsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate, selectedDuration]);

  function handleSelectDuration(duration) {
    setSelectedDuration(duration);
    setStep(STEP.DATE);
  }

  function handleSelectDate(dateStr) {
    setSelectedDate(dateStr);
    setStep(STEP.TIME);
  }

  function handleSelectTime(time) {
    setSelectedTime(time);
    setStep(STEP.DETAILS);
  }

  function handleContinueFromDetails() {
    const errors = validateForm(formData);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setStep(STEP.SUMMARY);
  }

  async function handleConfirm() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await createBooking({
        name: formData.name,
        surname: formData.surname,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        message: formData.message,
        privacyAccepted: formData.privacyAccepted,
        website: formData.website,
        date: selectedDate,
        time: selectedTime,
        duration: selectedDuration
      });
      setConfirmedBooking(res.booking);
      setStep(STEP.SUCCESS);
    } catch (err) {
      if (err.status === 409) {
        setSubmitError("Questo orario non è più disponibile. Seleziona un altro slot.");
        setStep(STEP.TIME);
        setSelectedTime(null);
        // Ricarica gli slot aggiornati
        fetchAvailability(selectedDate, selectedDuration).then((data) => setSlots(data.slots || []));
      } else {
        setSubmitError(err.message || "Si è verificato un errore. Riprova.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setStep(STEP.DURATION);
    setSelectedDuration(null);
    setSelectedDate(null);
    setSelectedTime(null);
    setFormData(EMPTY_FORM);
    setFormErrors({});
    setSubmitError(null);
    setConfirmedBooking(null);
  }

  function goBack() {
    setSubmitError(null);
    if (step === STEP.DATE) setStep(STEP.DURATION);
    else if (step === STEP.TIME) setStep(STEP.DATE);
    else if (step === STEP.DETAILS) setStep(STEP.TIME);
    else if (step === STEP.SUMMARY) setStep(STEP.DETAILS);
  }

  return (
    <div className="page">
      <header className="site-header">
        <div className="brand">
          <span className="brand-mark">
            <img src="/assets/logo/favicon.png" alt="Giordano Solution" />
          </span>
          <span className="brand-name">
            <strong>Giordano Solution</strong>
            <span className="brand-sub">Booking</span>
          </span>
        </div>
        <div className="header-tag">
          <span className="dot" />
          Disponibile ora
        </div>
      </header>

      <section className="hero">
        <div className="hero-eyebrow">Consulenza gratuita</div>
        <h1>Prenota una consulenza</h1>
        <p className="lede">
          Parliamo della tua azienda, analizziamo i tuoi processi e individuiamo le soluzioni
          software più adatte alle tue esigenze.
        </p>
        <div className="hero-traits">
          <span className="trait-chip">Digital Transformation</span>
          <span className="trait-chip">Industry 4.0</span>
          <span className="trait-chip">Consulenza B2B</span>
          <span className="trait-chip">Software su misura</span>
        </div>
      </section>

      <main className="booking-shell">
        <StepRail
          currentIndex={step}
          selectedDuration={selectedDuration}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
        />

        <div className="wizard-card">
          {step !== STEP.SUCCESS && (
            <div className="step-heading">
              <h2>
                {step === STEP.DURATION && "Scegli la durata della consulenza"}
                {step === STEP.DATE && "Scegli una data"}
                {step === STEP.TIME && "Scegli un orario"}
                {step === STEP.DETAILS && "I tuoi dati"}
                {step === STEP.SUMMARY && "Riepilogo prenotazione"}
              </h2>
              <span className="step-index">Step {step + 1} di 5</span>
            </div>
          )}

          {submitError && step !== STEP.TIME && <div className="form-alert">{submitError}</div>}

          {step === STEP.DURATION && (
            <>
              <DurationSelector selectedDuration={selectedDuration} onSelectDuration={handleSelectDuration} />
            </>
          )}

          {step === STEP.DATE && (
            <>
              <BookingCalendar selectedDate={selectedDate} onSelectDate={handleSelectDate} />
              <div className="actions-row">
                <button type="button" className="btn btn-ghost" onClick={goBack}>
                  ← Indietro
                </button>
              </div>
            </>
          )}

          {step === STEP.TIME && selectedDate && (
            <>
              {submitError && <div className="form-alert">{submitError}</div>}
              <TimeSlots
                date={selectedDate}
                slots={slots}
                loading={slotsLoading}
                error={slotsError}
                selectedTime={selectedTime}
                onSelectTime={handleSelectTime}
              />
              <div className="actions-row">
                <button type="button" className="btn btn-ghost" onClick={goBack}>
                  ← Indietro
                </button>
              </div>
            </>
          )}

          {step === STEP.DETAILS && (
            <>
              <BookingForm formData={formData} setFormData={setFormData} errors={formErrors} />
              <div className="actions-row">
                <button type="button" className="btn btn-ghost" onClick={goBack}>
                  ← Indietro
                </button>
                <button type="button" className="btn btn-primary" onClick={handleContinueFromDetails}>
                  Continua →
                </button>
              </div>
            </>
          )}

          {step === STEP.SUMMARY && (
            <>
              <BookingSummary date={selectedDate} time={selectedTime} duration={selectedDuration} formData={formData} />
              <div className="actions-row">
                <button type="button" className="btn btn-ghost" onClick={goBack} disabled={submitting}>
                  ← Indietro
                </button>
                <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={submitting}>
                  {submitting && <span className="spinner" />}
                  {submitting ? "Conferma in corso…" : "Conferma prenotazione"}
                </button>
              </div>
            </>
          )}

          {step === STEP.SUCCESS && (
            <SuccessScreen booking={confirmedBooking} email={formData.email} onReset={handleReset} />
          )}
        </div>
      </main>

      <div className="footer-note">Giordano Solution · Software · Digital Transformation · Industry 4.0</div>
    </div>
  );
}
