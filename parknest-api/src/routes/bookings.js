import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { Booking, Slot } from "../models.js";
import { auth, validate } from "../middleware.js";
import { HOLD_MIN, normVehicle, quote, withinHours } from "../lib/pricing.js";

const r = Router();
const vehicle = z.string().transform(normVehicle).refine((v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v), "Use a format like GJ01AB4421");
const input = z.object({ slotId: z.string().length(24), vehicleNumber: vehicle, start: z.coerce.date(), end: z.coerce.date() });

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
  const slot = await Slot.findOne({ _id: req.data.slotId, status: "approved" });
  if (!slot) return res.status(404).json({ error: "Slot not available" });
  const bad = checkTimes(req.data, slot);
  bad ? res.status(400).json({ error: bad }) : res.json(quote(slot, req.data.start, req.data.end));
});

// Creates the booking and holds the slot for HOLD_MIN minutes until payment.
// NOTE: check-then-insert can race under heavy load; wrap in a transaction (replica set) before launch.
r.post("/", auth("driver", "owner"), validate(input), async (req, res) => {
  const { slotId, vehicleNumber, start, end } = req.data;
  const slot = await Slot.findOne({ _id: slotId, status: "approved" });
  if (!slot) return res.status(404).json({ error: "Slot not available" });
  if (String(slot.owner) === req.user.id) return res.status(400).json({ error: "You can't book your own slot" });
  const bad = checkTimes(req.data, slot);
  if (bad) return res.status(400).json({ error: bad });
  const clash = await Booking.exists({
    slot: slot._id, start: { $lt: end }, end: { $gt: start },
    $or: [{ status: { $in: ["confirmed", "active"] } }, { status: "pending_payment", holdUntil: { $gt: new Date() } }],
  });
  if (clash) return res.status(409).json({ error: "Slot is already booked for that time" });
  const price = quote(slot, start, end);
  const booking = await Booking.create({
    slot: slot._id, driver: req.user.id, owner: slot.owner, vehicleNumber, start, end, ...price,
    holdUntil: new Date(Date.now() + HOLD_MIN * 60e3),
  });
  res.status(201).json(booking);
});

// Payment stub. Replace with Razorpay: create an order here, verify the signature in a webhook,
// then run the same "confirm" step below.
r.post("/:id/pay", auth(), validate(z.object({ method: z.enum(["upi", "card"]) })), async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, driver: req.user.id });
  if (!b) return res.status(404).json({ error: "Booking not found" });
  if (b.status !== "pending_payment") return res.status(409).json({ error: `Booking is ${b.status}` });
  if (b.holdUntil < new Date()) return res.status(410).json({ error: "Hold expired. Please book again." });
  b.status = "confirmed";
  b.holdUntil = undefined;
  b.otp = String(crypto.randomInt(100000, 1000000));
  b.qrToken = crypto.randomBytes(16).toString("hex");
  b.payment = { ref: "mock_" + crypto.randomBytes(6).toString("hex"), method: req.data.method, paidAt: new Date() };
  await b.save();
  res.json(b);
});

// Full refund up to 2 hours before start, none after.
r.post("/:id/cancel", auth(), async (req, res) => {
  const b = await Booking.findOne({ _id: req.params.id, driver: req.user.id });
  if (!b) return res.status(404).json({ error: "Booking not found" });
  if (!["pending_payment", "confirmed"].includes(b.status)) return res.status(409).json({ error: `Can't cancel a ${b.status} booking` });
  if (b.status === "confirmed" && b.start - Date.now() > 2 * 36e5) b.payment.refunded = b.total;
  b.status = "cancelled";
  await b.save();
  res.json(b);
});

const list = (field) => async (req, res) => {
  const filter = { [field]: req.user.id };
  if (req.query.status) filter.status = String(req.query.status);
  res.json(await Booking.find(filter).populate("slot", "label address location").sort("-start").limit(100));
};
r.get("/mine", auth(), list("driver"));
r.get("/owner", auth("owner", "admin"), list("owner"));

export default r;
