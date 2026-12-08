import { Router } from "express";
import { z } from "zod";
import { Booking, Review, Slot } from "../models.js";
import { auth, validate } from "../middleware.js";

const r = Router();

r.post("/", auth(), validate(z.object({ bookingId: z.string().length(24), rating: z.number().int().min(1).max(5), comment: z.string().max(500).optional() })), async (req, res) => {
  const b = await Booking.findOne({ _id: req.data.bookingId, driver: req.user.id, status: "completed" });
  if (!b) return res.status(404).json({ error: "Only completed bookings can be reviewed" });
  const review = await Review.create({ booking: b._id, slot: b.slot, from: req.user.id, rating: req.data.rating, comment: req.data.comment });
  const [agg] = await Review.aggregate([{ $match: { slot: b.slot } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
  await Slot.updateOne({ _id: b.slot }, { ratingAvg: Math.round(agg.avg * 10) / 10, ratingCount: agg.n });
  res.status(201).json(review);
});

r.get("/slot/:slotId", async (req, res) => res.json(await Review.find({ slot: req.params.slotId }).populate("from", "name").sort("-createdAt").limit(50)));

export default r;
