-- Schema per il sistema di booking Giordano Solution
-- Compatibile con qualsiasi Postgres serverless (Neon, Supabase, Railway, ecc.)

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

-- Necessario per gen_random_uuid() su alcuni provider Postgres:
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Vincolo EXCLUDE: impedisce a livello di database qualsiasi sovrapposizione
-- temporale tra due prenotazioni CONFERMATE nello stesso giorno, a
-- prescindere dalla durata di ciascuna (30/45/60 minuti). Sostituisce il
-- precedente semplice UNIQUE(date, start_time), che da solo non basta più
-- ora che le durate sono variabili.
ALTER TABLE bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    tsrange((date + start_time)::timestamp, (date + end_time)::timestamp, '[)') WITH &&
  ) WHERE (status = 'CONFIRMED');

