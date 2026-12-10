import { neon } from "@neondatabase/serverless";

let _sql;
export function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  _sql ??= neon(url);
  return _sql;
}

export const q = async (text, params = []) => {
  const s = sql();
  const r = await s.query(text, params);
  return Array.isArray(r) ? r : (r?.rows ?? []);
};

export async function initDb() {
  const stmts = [
    `CREATE EXTENSION IF NOT EXISTS pgcrypto`,
    `CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'driver',
      society_id UUID,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS vehicles (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      number TEXT NOT NULL,
      type TEXT NOT NULL,
      UNIQUE(user_id, number)
    )`,
    `CREATE TABLE IF NOT EXISTS societies (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      address TEXT,
      city TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `ALTER TABLE users DROP CONSTRAINT IF EXISTS users_society_id_fkey`,
    `ALTER TABLE users ADD CONSTRAINT users_society_id_fkey FOREIGN KEY (society_id) REFERENCES societies(id) ON DELETE SET NULL`,
    `CREATE TABLE IF NOT EXISTS slots (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      society_id UUID REFERENCES societies(id) ON DELETE SET NULL,
      label TEXT NOT NULL,
      vehicle_type TEXT NOT NULL,
      covered BOOLEAN NOT NULL DEFAULT FALSE,
      address TEXT,
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      price_hour INT, price_day INT, price_month INT,
      days INT[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6],
      available_from TEXT NOT NULL DEFAULT '00:00',
      available_to TEXT NOT NULL DEFAULT '23:59',
      status TEXT NOT NULL DEFAULT 'pending',
      review_note TEXT,
      rating_avg NUMERIC(3,1) NOT NULL DEFAULT 0,
      rating_count INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS bookings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
      driver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vehicle_number TEXT NOT NULL,
      start_time TIMESTAMPTZ NOT NULL,
      end_time TIMESTAMPTZ NOT NULL,
      unit TEXT,
      amount INT NOT NULL DEFAULT 0,
      owner_fee INT NOT NULL DEFAULT 0,
      user_fee INT NOT NULL DEFAULT 0,
      total INT NOT NULL DEFAULT 0,
      owner_payout INT NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending_payment',
      hold_until TIMESTAMPTZ,
      otp TEXT,
      qr_token TEXT,
      payment_ref TEXT,
      payment_method TEXT,
      paid_at TIMESTAMPTZ,
      payout_released BOOLEAN NOT NULL DEFAULT FALSE,
      refunded INT NOT NULL DEFAULT 0,
      entry_at TIMESTAMPTZ,
      exit_at TIMESTAMPTZ,
      overstay_minutes INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS reviews (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
      slot_id UUID NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
      from_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE TABLE IF NOT EXISTS contact_leads (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL, phone TEXT, email TEXT, role TEXT, message TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_slots_status ON slots(status)`,
    `CREATE INDEX IF NOT EXISTS idx_bookings_slot_time ON bookings(slot_id, start_time, end_time)`
  ];
  for (const s of stmts) await q(s);
}

export async function dbHealth() {
  const rows = await q("SELECT NOW() AS now, current_database() AS db, current_user AS usr");
  return { ok: true, ...rows[0] };
}
