import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { mapBooking, mapSlot, query, withTx } from "../db.js";
import { auth, validate } from "../middleware.js";
import { HOLD_MIN, normVehicle, quote, withinHours } from "../lib/pricing.js";

const r = Router();
const vehicle = z.string().transform(normVehicle).refine((v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v), "Use a format like GJ01AB4421");
const input = z.object({ slotId: z.string().uuid(), vehicleNumber: vehicle, start: z.coerce.date(), end: z.coerce.date() });

function checkTimes({ start, end }, slot) {
  const now = Date.now();
  if (end <= start) return "End must be after start";
  if (start < now - 5 * 60e3) return "Start time is in the past";
  if (start > now + 90 * 864e5) return "You can book up to 90 days ahead";
  if (end - start < 30 * 60e3) return "Minimum booking is 30 minutes";
  if (!withinHours(slot, start, end)) return "Outside the owner's available hours";
  return null;
}

// Price preview before booking.
r.post("/quote", auth(), validate(input), async (req, res) => {
  const { rows } = await query(`SELECT * FROM slots WHERE id = $1 AND status = 'approved'`, [req.data.slotId]);
  const slot = mapSlot(rows[0]);
  if (!slot) return res.status(404).json({ error: "Slot not available" });
  const bad = checkTimes(req.data, slot);
  bad ? res.status(400).json({ error: bad }) : res.json(quote(slot, req.data.start, req.data.end));
});

// Creates the booking and holds the slot for HOLD_MIN minutes until payment.
r.post("/", auth("driver", "owner"), validate(input), async (req, res) => {
  const { slotId, vehicleNumber, start, end } = req.data;
  const out = await withTx(async (client) => {
    const { rows: slotRows } = await client.query(`SELECT * FROM slots WHERE id = $1 AND status = 'approved' FOR UPDATE`, [slotId]);
    const slot = mapSlot(slotRows[0]);
    if (!slot) return { status: 404, body: { error: "Slot not available" } };
    if (slot.owner === req.user.id) return { status: 400, body: { error: "You can't book your own slot" } };
    const bad = checkTimes(req.data, slot);
    if (bad) return { status: 400, body: { error: bad } };

    const clash = await client.query(
      `SELECT 1 FROM bookings
       WHERE slot_id = $1 AND start_time < $3 AND end_time > $2
         AND (status IN ('confirmed', 'active') OR (status = 'pending_payment' AND hold_until > now()))
       LIMIT 1`,
      [slot.id, start, end],
    );
    if (clash.rowCount) return { status: 409, body: { error: "Slot is already booked for that time" } };

    const price = quote(slot, start, end);
    const holdUntil = new Date(Date.now() + HOLD_MIN * 60e3);
    const { rows } = await client.query(
      `INSERT INTO bookings (slot_id, driver_id, owner_id, vehicle_number, start_time, end_time, unit, amount, owner_fee, user_fee, total, owner_payout, hold_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       RETURNING *`,
      [slot.id, req.user.id, slot.owner, vehicleNumber, start, end, price.unit, price.amount, price.ownerFee, price.userFee, price.total, price.ownerPayout, holdUntil],
    );
    return { status: 201, body: mapBooking(rows[0]) };
  });
  res.status(out.status).json(out.body);
});

// Payment stub. Replace with Razorpay: create an order here, verify the signature in a webhook.
r.post("/:id/pay", auth(), validate(z.object({ method: z.enum(["upi", "card"]) })), async (req, res) => {
  const { rows: existing } = await query(`SELECT * FROM bookings WHERE id = $1 AND driver_id = $2`, [req.params.id, req.user.id]);
  const b = existing[0];
  if (!b) return res.status(404).json({ error: "Booking not found" });
  if (b.status !== "pending_payment") return res.status(409).json({ error: `Booking is ${b.status}` });
  if (new Date(b.hold_until) < new Date()) return res.status(410).json({ error: "Hold expired. Please book again." });

  const otp = String(crypto.randomInt(100000, 1000000));
  const qrToken = crypto.randomBytes(16).toString("hex");
  const paymentRef = "mock_" + crypto.randomBytes(6).toString("hex");

  const { rows } = await query(
    `UPDATE bookings
     SET status = 'confirmed', hold_until = NULL, otp = $1, qr_token = $2, payment_ref = $3, payment_method = $4, paid_at = now()
     WHERE id = $5
     RETURNING *`,
    [otp, qrToken, paymentRef, req.data.method, b.id],
  );
  res.json(mapBooking(rows[0]));
});

// Full refund up to 2 hours before start, none after.
r.post("/:id/cancel", auth(), async (req, res) => {
  const { rows: existing } = await query(`SELECT * FROM bookings WHERE id = $1 AND driver_id = $2`, [req.params.id, req.user.id]);
  const b = existing[0];
  if (!b) return res.status(404).json({ error: "Booking not found" });
  if (!["pending_payment", "confirmed"].includes(b.status)) return res.status(409).json({ error: `Can't cancel a ${b.status} booking` });

  const refunded = b.status === "confirmed" && new Date(b.start_time).getTime() - Date.now() > 2 * 36e5 ? b.total : 0;

  const { rows } = await query(
    `UPDATE bookings SET status = 'cancelled', refunded = $1 WHERE id = $2 RETURNING *`,
    [refunded, b.id],
  );
  res.json(mapBooking(rows[0]));
});

const list = (col) => async (req, res) => {
  const params = [req.user.id];
  const where = [`b.${col} = $1`];
  if (req.query.status) { params.push(String(req.query.status)); where.push(`b.status = $2`); }
  const { rows } = await query(
    `SELECT b.*, s.label AS slot_label, s.address AS slot_address, s.lat AS slot_lat, s.lng AS slot_lng
     FROM bookings b
     JOIN slots s ON s.id = b.slot_id
     WHERE ${where.join(" AND ")}
     ORDER BY b.start_time DESC
     LIMIT 100`,
    params,
  );
  res.json(rows.map(mapBooking));
};
r.get("/mine", auth(), list("driver_id"));
r.get("/owner", auth("owner", "admin"), list("owner_id"));

export default r;
