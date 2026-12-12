import { Pool } from "@neondatabase/serverless";

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const query = (text, params = []) => pool.query(text, params);

export async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export const mapUser = (u, vehicles = []) => u && ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone ?? undefined,
  role: u.role,
  society: u.society_id ?? undefined,
  vehicles,
});

export const mapSlot = (s) => s && ({
  _id: s.id,
  id: s.id,
  owner: s.owner_id,
  society: s.society_id,
  label: s.label,
  vehicleType: s.vehicle_type,
  covered: s.covered,
  address: s.address ?? undefined,
  location: { type: "Point", coordinates: [s.lng, s.lat] },
  pricing: {
    ...(s.price_hour != null ? { hour: s.price_hour } : {}),
    ...(s.price_day != null ? { day: s.price_day } : {}),
    ...(s.price_month != null ? { month: s.price_month } : {}),
  },
  availability: {
    days: s.days ?? [0, 1, 2, 3, 4, 5, 6],
    from: s.available_from ?? "00:00",
    to: s.available_to ?? "23:59",
  },
  status: s.status,
  reviewNote: s.review_note ?? undefined,
  ratingAvg: Number(s.rating_avg ?? 0),
  ratingCount: s.rating_count ?? 0,
  ...(s.distance !== undefined ? { distance: Math.round(Number(s.distance)) } : {}),
  createdAt: s.created_at,
});

export const mapBooking = (b) => b && ({
  _id: b.id,
  id: b.id,
  slot: b.slot_label ? { _id: b.slot_id, label: b.slot_label, address: b.slot_address, location: b.slot_lng != null ? { type: "Point", coordinates: [b.slot_lng, b.slot_lat] } : undefined } : b.slot_id,
  driver: b.driver_id,
  owner: b.owner_id,
  vehicleNumber: b.vehicle_number,
  start: b.start_time,
  end: b.end_time,
  unit: b.unit,
  amount: b.amount,
  ownerFee: b.owner_fee,
  userFee: b.user_fee,
  total: b.total,
  ownerPayout: b.owner_payout,
  status: b.status,
  holdUntil: b.hold_until ?? undefined,
  otp: b.otp ?? undefined,
  qrToken: b.qr_token ?? undefined,
  payment: {
    ...(b.payment_ref ? { ref: b.payment_ref } : {}),
    ...(b.payment_method ? { method: b.payment_method } : {}),
    ...(b.paid_at ? { paidAt: b.paid_at } : {}),
    released: Boolean(b.payout_released),
    refunded: b.refunded ?? 0,
  },
  entryAt: b.entry_at ?? undefined,
  exitAt: b.exit_at ?? undefined,
  overstayMinutes: b.overstay_minutes ?? 0,
  createdAt: b.created_at,
});
