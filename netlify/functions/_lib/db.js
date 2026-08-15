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
 * Crea la tabella/indici/vincoli se non esistono ancora. Viene eseguito una
 * sola volta per istanza "calda" della function.
 *
 * NOTA IMPORTANTE: dato che ora la durata della consulenza è scelta
 * dall'utente (30/45/60 minuti), un semplice indice UNIQUE su
 * (date, start_time) non basta più a prevenire le sovrapposizioni (es. una
 * prenotazione 10:00-10:45 e una 10:30-11:00 avrebbero start_time diversi
 * ma si sovrappongono). Per questo aggiungiamo un vincolo EXCLUDE a livello
 * di database sull'intervallo effettivo [inizio, fine): è Postgres stesso,
 * in modo atomico, a rifiutare qualsiasi inserimento che si sovrapponga a
 * una prenotazione CONFERMATA esistente, indipendentemente dalla durata.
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

    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings (date);

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'bookings_no_overlap'
      ) THEN
        ALTER TABLE bookings
          ADD CONSTRAINT bookings_no_overlap
          EXCLUDE USING gist (
            tsrange((date + start_time)::timestamp, (date + end_time)::timestamp, '[)') WITH &&
          ) WHERE (status = 'CONFIRMED');
      END IF;
    END $$;
  `);
  initialized = true;
}
