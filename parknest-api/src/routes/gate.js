import { Router } from "express";
import { z } from "zod";
import { query } from "../db.js";
import { auth, validate } from "../middleware.js";
import { GRACE_MIN, normVehicle } from "../lib/pricing.js";

const r = Router();

// Guard scans the QR token or types the OTP, plus the vehicle number.
r.post("/verify", auth("guard", "society_admin", "admin"), validate(z.object({
  code: z.string().min(4),
  vehicleNumber: z.string().transform(normVehicle),
  action: z.enum(["entry", "exit"]),
})), async (req, res) => {
  const { code, vehicleNumber, action } = req.data;
  const { rows } = await query(
    `SELECT b.*, s.label AS slot_label, s.society_id AS slot_society_id
     FROM bookings b
     JOIN slots s ON s.id = b.slot_id
     WHERE b.vehicle_number = $1
       AND (b.otp = $2 OR b.qr_token = $2)
       AND b.status IN ('confirmed', 'active')
     LIMIT 1`,
    [vehicleNumber, code],
  );
  const b = rows[0];
  if (!b) return res.status(404).json({ allowed: false, reason: "No matching booking" });

  const { rows: meRows } = await query(`SELECT society_id FROM users WHERE id = $1`, [req.user.id]);
  const me = meRows[0];
  if (req.user.role !== "admin" && b.slot_society_id !== me?.society_id) {
    return res.status(403).json({ allowed: false, reason: "Booking is for another society" });
  }

  const now = new Date();
  if (action === "entry") {
    const startMs = new Date(b.start_time).getTime();
    const endMs = new Date(b.end_time).getTime();
    if (now.getTime() < startMs - 15 * 60e3 || now.getTime() > endMs) {
      return res.status(409).json({ allowed: false, reason: "Outside the booked time" });
    }
    await query(
      `UPDATE bookings SET status = 'active', entry_at = COALESCE(entry_at, $1) WHERE id = $2`,
      [now, b.id],
    );
    return res.json({ allowed: true, slot: b.slot_label, until: b.end_time });
  }

  const overstayMinutes = Math.max(0, Math.round((now.getTime() - new Date(b.end_time).getTime()) / 6e4) - GRACE_MIN);
  await query(
    `UPDATE bookings
     SET overstay_minutes = $1, status = 'completed', exit_at = $2, payout_released = true
     WHERE id = $3`,
    [overstayMinutes, now, b.id],
  );
  res.json({ allowed: true, overstayMinutes });
});

export default r;
