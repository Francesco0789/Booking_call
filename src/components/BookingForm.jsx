import React from "react";

export default function BookingForm({ formData, setFormData, errors }) {
  const update = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }));
  const updateChecked = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.checked }));

  return (
    <div className="form-grid">
      {/* Honeypot: campo invisibile, i bot lo compilano, gli utenti reali no. */}
      <div className="honeypot-field" aria-hidden="true">
        <label htmlFor="website">Non compilare questo campo</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={formData.website}
          onChange={update("website")}
        />
      </div>

      <div className={`field ${errors.name ? "error" : ""}`}>
        <label htmlFor="name">Nome <span className="req">*</span></label>
        <input id="name" value={formData.name} onChange={update("name")} autoComplete="given-name" />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>

      <div className={`field ${errors.surname ? "error" : ""}`}>
        <label htmlFor="surname">Cognome <span className="req">*</span></label>
        <input id="surname" value={formData.surname} onChange={update("surname")} autoComplete="family-name" />
        {errors.surname && <span className="field-error">{errors.surname}</span>}
      </div>

      <div className={`field ${errors.email ? "error" : ""}`}>
        <label htmlFor="email">Email <span className="req">*</span></label>
        <input id="email" type="email" value={formData.email} onChange={update("email")} autoComplete="email" />
        {errors.email && <span className="field-error">{errors.email}</span>}
      </div>

      <div className={`field ${errors.phone ? "error" : ""}`}>
        <label htmlFor="phone">Telefono <span className="req">*</span></label>
        <input id="phone" type="tel" value={formData.phone} onChange={update("phone")} autoComplete="tel" />
        {errors.phone && <span className="field-error">{errors.phone}</span>}
      </div>

      <div className="field full">
        <label htmlFor="company">Azienda</label>
        <input id="company" value={formData.company} onChange={update("company")} autoComplete="organization" />
      </div>

      <div className="field full">
        <label htmlFor="message">Messaggio / motivo della consulenza</label>
        <textarea
          id="message"
          value={formData.message}
          onChange={update("message")}
          placeholder="Raccontaci brevemente le tue esigenze…"
        />
      </div>

      <div className={`field full ${errors.privacyAccepted ? "error" : ""}`}>
        <div className="consent-row">
          <input
            id="privacy"
            type="checkbox"
            checked={formData.privacyAccepted}
            onChange={updateChecked("privacyAccepted")}
          />
          <label htmlFor="privacy">
            Accetto il trattamento dei dati personali secondo la Privacy Policy. <span className="req">*</span>
          </label>
        </div>
        {errors.privacyAccepted && <span className="field-error">{errors.privacyAccepted}</span>}
      </div>
    </div>
  );
}
