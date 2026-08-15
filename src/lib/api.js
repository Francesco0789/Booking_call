const FUNCTIONS_BASE = "/.netlify/functions";

export async function fetchAvailability(dateStr, duration) {
  const res = await fetch(
    `${FUNCTIONS_BASE}/get-availability?date=${encodeURIComponent(dateStr)}&duration=${encodeURIComponent(duration)}`
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || "Impossibile recuperare gli slot disponibili.");
    error.status = res.status;
    throw error;
  }
  return data;
}

export async function createBooking(payload) {
  const res = await fetch(`${FUNCTIONS_BASE}/create-booking`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.error || "Errore durante la prenotazione.");
    error.status = res.status;
    error.details = data.details;
    throw error;
  }

  return data;
}
