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

-- Indice UNICO parziale: impedisce a livello di database due prenotazioni
-- CONFERMATE sullo stesso giorno/orario. Questa è la vera protezione
-- anti-doppia-prenotazione (il controllo applicativo da solo non basta
-- in caso di richieste concorrenti).
CREATE UNIQUE INDEX IF NOT EXISTS uniq_confirmed_slot
  ON bookings (date, start_time)
  WHERE status = 'CONFIRMED';

CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings (date);

-- Necessario per gen_random_uuid() su alcuni provider Postgres:
CREATE EXTENSION IF NOT EXISTS pgcrypto;
