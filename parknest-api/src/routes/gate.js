import { Router } from "express";
import { z } from "zod";
import { q } from "../db.js";
import { auth, validate } from "../middleware.js";
import { GRACE_MIN, normVehicle } from "../lib/pricing.js";

const r = Router();

r.post("/verify", auth("guard", "society_admin", "admin"), validate(z.object({
  code: z.string().min(4), vehicleNumber: z.string().transform(normVehicle), action: z.enum(["entry", "exit"]),
})), async (req, res) => {
  const { code, vehicleNumber, action } = req.data;
  const rows = await q(
    `SELECT b.*, s.label AS slot_label, s.society_id AS slot_society_id, s.end_time AS slot_end
     FROM bookings b JOIN slots s ON s.id=b.slot_id
     WHERE b.vehicle_number=$1 AND (b.otp=$2 OR b.qr_token=$2) AND b.status IN ('confirmed','active')
     LIMIT 1`,
    [vehicleNumber, code]
  );
  const b = rows[0];
  if (!b) return res.status(404).json({ allowed: false, reason: "No matching booking" });
  const me = (await q(`SELECT society_id FROM users WHERE id=$1`, [req.user.id]))[0];
  if (req.user.role !== "admin" && String(b.slot_society_id) !== String(me?.society_id)) return res.status(403).json({ allowed: false, reason: "Booking is for another society" });
  const now = new Date();
  if (action === "entry") {
    if (now < new Date(new Date(b.start_time).getTime() - 15 * 60e3) || now > new Date(b.end_time)) return res.status(409).json({ allowed: false, reason: "Outside the booked time" });
    await q(`UPDATE bookings SET status='active', entry_at=COALESCE(entry_at,NOW()) WHERE id=$1`, [b.id]);
    return res.json({ allowed: true, slot: b.slot_label, until: b.end_time });
  }
  const overstay = Math.max(0, Math.round((now - new Date(b.end_time)) / 6e4) - GRACE_MIN);
  await q(`UPDATE bookings SET status='completed', exit_at=NOW(), overstay_minutes=$1, payout_released=TRUE WHERE id=$2`, [overstay, b.id]);
  res.json({ allowed: true, overstayMinutes: overstay });
});

export default r;
