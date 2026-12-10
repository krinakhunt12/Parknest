import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { q } from "../db.js";
import { auth, validate } from "../middleware.js";
import { HOLD_MIN, normVehicle, quote, withinHours } from "../lib/pricing.js";

const r = Router();
const vehicle = z.string().transform(normVehicle).refine((v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v), "Use a format like GJ01AB4421");
const input = z.object({ slotId: z.string().uuid(), vehicleNumber: vehicle, start: z.coerce.date(), end: z.coerce.date() });

const slotFromRow = (s) => ({
  id: s.id, owner: s.owner_id, society: s.society_id, label: s.label, vehicleType: s.vehicle_type, covered: s.covered,
  pricing: { hour: s.price_hour ?? undefined, day: s.price_day ?? undefined, month: s.price_month ?? undefined },
  availability: { days: s.days, from: s.available_from, to: s.available_to }, status: s.status,
});
const mapBooking = (b) => ({
  _id: b.id, slot: b.slot_label ? { _id: b.slot_id, label: b.slot_label, address: b.slot_address } : b.slot_id,
  driver: b.driver_id, owner: b.owner_id, vehicleNumber: b.vehicle_number,
  start: b.start_time, end: b.end_time, unit: b.unit, amount: b.amount, ownerFee: b.owner_fee, userFee: b.user_fee,
  total: b.total, ownerPayout: b.owner_payout, status: b.status, holdUntil: b.hold_until, otp: b.otp, qrToken: b.qr_token,
  payment: { ref: b.payment_ref, method: b.payment_method, paidAt: b.paid_at, released: b.payout_released, refunded: b.refunded },
});

function checkTimes({ start, end }, slot) {
  const now = Date.now();
  if (end <= start) return "End must be after start";
  if (start < now - 5 * 60e3) return "Start time is in the past";
  if (start > now + 90 * 864e5) return "You can book up to 90 days ahead";
  if (end - start < 30 * 60e3) return "Minimum booking is 30 minutes";
  if (!withinHours(slot, start, end)) return "Outside the owner's available hours";
  return null;
}

r.post("/quote", auth(), validate(input), async (req, res) => {
  const rows = await q(`SELECT * FROM slots WHERE id=$1 AND status='approved'`, [req.data.slotId]);
  const slot = rows[0] && slotFromRow(rows[0]);
  if (!slot) return res.status(404).json({ error: "Slot not available" });
  const bad = checkTimes(req.data, slot);
  if (bad) return res.status(400).json({ error: bad });
  const price = quote(slot, req.data.start, req.data.end);
  if (!price) return res.status(400).json({ error: "No pricing configured for this duration" });
  res.json(price);
});

r.post("/", auth("driver", "owner"), validate(input), async (req, res) => {
  const { slotId, vehicleNumber, start, end } = req.data;
  const rows = await q(`SELECT * FROM slots WHERE id=$1 AND status='approved'`, [slotId]);
  const slot = rows[0] && slotFromRow(rows[0]);
  if (!slot) return res.status(404).json({ error: "Slot not available" });
  if (String(slot.owner) === req.user.id) return res.status(400).json({ error: "You can't book your own slot" });
  const bad = checkTimes(req.data, slot);
  if (bad) return res.status(400).json({ error: bad });
  const clash = await q(
    `SELECT 1 FROM bookings WHERE slot_id=$1 AND start_time < $3 AND end_time > $2
     AND (status IN ('confirmed','active') OR (status='pending_payment' AND hold_until > NOW())) LIMIT 1`,
    [slotId, start.toISOString(), end.toISOString()]
  );
  if (clash.length) return res.status(409).json({ error: "Slot is already booked for that time" });
  const price = quote(slot, start, end);
  if (!price) return res.status(400).json({ error: "No pricing configured for this duration" });
  const holdUntil = new Date(Date.now() + HOLD_MIN * 60e3).toISOString();
  const ins = await q(
    `INSERT INTO bookings (slot_id,driver_id,owner_id,vehicle_number,start_time,end_time,unit,amount,owner_fee,user_fee,total,owner_payout,hold_until)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
    [slot.id, req.user.id, slot.owner, vehicleNumber, start.toISOString(), end.toISOString(), price.unit, price.amount, price.ownerFee, price.userFee, price.total, price.ownerPayout, holdUntil]
  );
  res.status(201).json(mapBooking(ins[0]));
});

r.post("/:id/pay", auth(), validate(z.object({ method: z.enum(["upi", "card"]) })), async (req, res) => {
  const rows = await q(`SELECT * FROM bookings WHERE id=$1 AND driver_id=$2`, [req.params.id, req.user.id]);
  const b = rows[0];
  if (!b) return res.status(404).json({ error: "Booking not found" });
  if (b.status !== "pending_payment") return res.status(409).json({ error: `Booking is ${b.status}` });
  if (new Date(b.hold_until) < new Date()) return res.status(410).json({ error: "Hold expired. Please book again." });
  const otp = String(crypto.randomInt(100000, 1000000));
  const qrToken = crypto.randomBytes(16).toString("hex");
  const ref = "mock_" + crypto.randomBytes(6).toString("hex");
  const upd = await q(
    `UPDATE bookings SET status='confirmed', hold_until=NULL, otp=$1, qr_token=$2, payment_ref=$3, payment_method=$4, paid_at=NOW() WHERE id=$5 RETURNING *`,
    [otp, qrToken, ref, req.data.method, b.id]
  );
  res.json(mapBooking(upd[0]));
});

r.post("/:id/cancel", auth(), async (req, res) => {
  const rows = await q(`SELECT * FROM bookings WHERE id=$1 AND driver_id=$2`, [req.params.id, req.user.id]);
  const b = rows[0];
  if (!b) return res.status(404).json({ error: "Booking not found" });
  if (!["pending_payment", "confirmed"].includes(b.status)) return res.status(409).json({ error: `Can't cancel a ${b.status} booking` });
  let refunded = b.refunded || 0;
  if (b.status === "confirmed" && new Date(b.start_time).getTime() - Date.now() > 2 * 36e5) refunded = b.total;
  const upd = await q(`UPDATE bookings SET status='cancelled', refunded=$1 WHERE id=$2 RETURNING *`, [refunded, b.id]);
  res.json(mapBooking(upd[0]));
});

r.get("/mine", auth(), async (req, res) => {
  const rows = await q(`SELECT b.*, s.label AS slot_label, s.address AS slot_address FROM bookings b LEFT JOIN slots s ON s.id=b.slot_id WHERE b.driver_id=$1 ORDER BY b.start_time DESC LIMIT 100`, [req.user.id]);
  res.json(rows.map(mapBooking));
});
r.get("/owner", auth("owner", "admin"), async (req, res) => {
  const rows = await q(`SELECT b.*, s.label AS slot_label, s.address AS slot_address FROM bookings b LEFT JOIN slots s ON s.id=b.slot_id WHERE b.owner_id=$1 ORDER BY b.start_time DESC LIMIT 100`, [req.user.id]);
  res.json(rows.map(mapBooking));
});

export default r;
