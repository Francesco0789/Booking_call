import pg from "pg";

const { Pool } = pg;

let pool;

/**
 * Restituisce un pool di connessioni riutilizzabile tra invocazioni
 * "calde" della stessa function (best practice per Netlify Functions).
 */
export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL non configurata. Imposta la variabile d'ambiente su Netlify."
    );
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 3,
      idleTimeoutMillis: 10000
    });
  }
  return pool;
}

let initialized = false;

/**
 * Crea la tabella/indici se non esistono ancora. Viene eseguito una sola
 * volta per istanza "calda" della function.
 */
export async function ensureSchema() {
  if (initialized) return;
  const client = getPool();
  await client.query(`
    CREATE EXTENSION IF NOT EXISTS pgcrypto;

    CREATE TABLE IF NOT EXISTS bookings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      surname TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      company TEXT,
      message TEXT,
      date DATE NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      duration INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'CONFIRMED'
        CHECK (status IN ('CONFIRMED', 'CANCELLED', 'COMPLETED')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS uniq_confirmed_slot
      ON bookings (date, start_time)
      WHERE status = 'CONFIRMED';

    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings (date);
  `);
  initialized = true;
}
