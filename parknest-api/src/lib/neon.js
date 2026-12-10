import { neon } from "@neondatabase/serverless";

let _sql;
export function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  _sql ??= neon(process.env.DATABASE_URL);
  return _sql;
}

export async function ensureNeonSchema() {
  const s = sql();
  await s`CREATE TABLE IF NOT EXISTS contact_leads (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    role TEXT,
    message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
}

export async function neonHealth() {
  const s = sql();
  const rows = await s`SELECT NOW() AS now, current_database() AS db`;
  return { ok: true, ...rows[0] };
}
