import { Router } from "express";
import { z } from "zod";
import { Booking, User } from "../models.js";
import { auth, validate } from "../middleware.js";
import { GRACE_MIN, normVehicle } from "../lib/pricing.js";

const r = Router();

// Guard scans the QR token or types the OTP, plus the vehicle number.
r.post("/verify", auth("guard", "society_admin", "admin"), validate(z.object({
  code: z.string().min(4), vehicleNumber: z.string().transform(normVehicle), action: z.enum(["entry", "exit"]),
})), async (req, res) => {
  const { code, vehicleNumber, action } = req.data;
  const b = await Booking.findOne({ vehicleNumber, $or: [{ otp: code }, { qrToken: code }], status: { $in: ["confirmed", "active"] } }).populate("slot");
  if (!b) return res.status(404).json({ allowed: false, reason: "No matching booking" });
  const me = await User.findById(req.user.id);
  if (req.user.role !== "admin" && String(b.slot.society) !== String(me.society)) return res.status(403).json({ allowed: false, reason: "Booking is for another society" });
  const now = new Date();
  if (action === "entry") {
    if (now < new Date(b.start - 15 * 60e3) || now > b.end) return res.status(409).json({ allowed: false, reason: "Outside the booked time" });
    b.status = "active";
    b.entryAt ??= now;
    await b.save();
    return res.json({ allowed: true, slot: b.slot.label, until: b.end });
  }
  b.overstayMinutes = Math.max(0, Math.round((now - b.end) / 6e4) - GRACE_MIN);
  b.status = "completed";
  b.exitAt = now;
  b.payment.released = true; // owner payout becomes due
  await b.save();
  res.json({ allowed: true, overstayMinutes: b.overstayMinutes });
});

export default r;
