import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Booking, Slot, Society } from "../models.js";
import { auth, validate } from "../middleware.js";

const r = Router();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const pricing = z.object({ hour: z.number().positive().optional(), day: z.number().positive().optional(), month: z.number().positive().optional() })
  .refine((p) => p.hour || p.day || p.month, "Set at least one price");
const availability = z.object({ days: z.array(z.number().int().min(0).max(6)).min(1), from: time, to: time });
const body = z.object({
  society: z.string().length(24), label: z.string().min(1).max(40), vehicleType: z.enum(["car", "bike"]), covered: z.boolean().default(false),
  address: z.string().max(200).optional(), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180),
  pricing, availability: availability.optional(), photos: z.array(z.string().url()).max(6).optional(),
});

// GET /api/slots/search?lat=&lng=&radius=3000&vehicle=car&covered=true&maxHourly=50&from=&to=
r.get("/search", validate(z.object({
  lat: z.coerce.number(), lng: z.coerce.number(), radius: z.coerce.number().min(100).max(20000).default(3000),
  vehicle: z.enum(["car", "bike"]).optional(), covered: z.enum(["true", "false"]).optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(),
}), "query"), async (req, res) => {
  const q = req.data;
  const match = { status: "approved" };
  if (q.vehicle) match.vehicleType = q.vehicle;
  if (q.covered) match.covered = q.covered === "true";
  let slots = await Slot.aggregate([
    { $geoNear: { near: { type: "Point", coordinates: [q.lng, q.lat] }, distanceField: "distance", maxDistance: q.radius, spherical: true, query: match } },
    { $limit: 60 }, { $project: { photos: 1, label: 1, vehicleType: 1, covered: 1, address: 1, location: 1, pricing: 1, availability: 1, ratingAvg: 1, ratingCount: 1, distance: 1 } },
  ]);
  if (q.from && q.to) { // hide slots already booked in that window
    const busy = new Set((await Booking.find({
      slot: { $in: slots.map((s) => s._id) }, start: { $lt: q.to }, end: { $gt: q.from },
      $or: [{ status: { $in: ["confirmed", "active"] } }, { status: "pending_payment", holdUntil: { $gt: new Date() } }],
    }).distinct("slot")).map(String));
    slots = slots.filter((s) => !busy.has(String(s._id)));
  }
  res.json(slots);
});

r.get("/mine", auth("owner", "admin"), async (req, res) => res.json(await Slot.find({ owner: req.user.id }).sort("-createdAt")));

r.get("/:id", async (req, res) => {
  const slot = await Slot.findOne({ _id: req.params.id, status: "approved" });
  slot ? res.json(slot) : res.status(404).json({ error: "Slot not found" });
});

// New slots wait for the society committee to approve them.
r.post("/", auth("owner", "admin"), validate(body), async (req, res) => {
  const { lat, lng, ...rest } = req.data;
  if (!(await Society.exists({ _id: rest.society }))) return res.status(404).json({ error: "Society not found" });
  const slot = await Slot.create({ ...rest, owner: req.user.id, location: { type: "Point", coordinates: [lng, lat] } });
  res.status(201).json(slot);
});

r.patch("/:id", auth("owner", "admin"), validate(z.object({
  label: z.string().min(1).max(40), covered: z.boolean(), address: z.string().max(200), pricing, availability,
  status: z.enum(["approved", "paused"]),
}).partial()), async (req, res) => {
  const slot = await Slot.findOne({ _id: req.params.id, owner: req.user.id });
  if (!slot) return res.status(404).json({ error: "Slot not found" });
  if (req.data.status && !["approved", "paused"].includes(slot.status)) return res.status(409).json({ error: "Only approved slots can be paused or resumed" });
  Object.assign(slot, req.data);
  await slot.save();
  res.json(slot);
});

r.delete("/:id", auth("owner", "admin"), async (req, res) => {
  const slot = await Slot.findOne({ _id: req.params.id, owner: req.user.id });
  if (!slot) return res.status(404).json({ error: "Slot not found" });
  if (await Booking.exists({ slot: slot._id, end: { $gt: new Date() }, status: { $in: ["confirmed", "active"] } })) return res.status(409).json({ error: "Slot has upcoming bookings" });
  await slot.deleteOne();
  res.status(204).end();
});

export default r;
