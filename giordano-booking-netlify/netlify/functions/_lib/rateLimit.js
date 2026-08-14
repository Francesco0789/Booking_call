/**
 * Rate limiting semplice, in-memory, per istanza "calda" della function.
 * Non è distribuito tra tutte le istanze serverless, ma è sufficiente come
 * prima barriera leggera contro spam/flood, come richiesto (niente CAPTCHA).
 */
const hits = new Map();

const WINDOW_MS = 60 * 1000; // 1 minuto
const MAX_REQUESTS = 5;

export function isRateLimited(identifier) {
  const now = Date.now();
  const record = hits.get(identifier) || { count: 0, windowStart: now };

  if (now - record.windowStart > WINDOW_MS) {
    record.count = 0;
    record.windowStart = now;
  }

  record.count += 1;
  hits.set(identifier, record);

  return record.count > MAX_REQUESTS;
}
