import { Router } from "express";
import mongoose from "mongoose";
import { Booking, Slot } from "../models.js";
import { auth } from "../middleware.js";

const r = Router();

// Numbers for the owner dashboard.
r.get("/stats", auth("owner", "admin"), async (req, res) => {
  const owner = new mongoose.Types.ObjectId(req.user.id);
  const since = new Date(Date.now() - 7 * 864e5);
  const paid = { $in: ["confirmed", "active", "completed"] };
  const [daily, totals, active, slots] = await Promise.all([
    Booking.aggregate([
      { $match: { owner, status: paid, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } }, earnings: { $sum: "$ownerPayout" }, bookings: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([{ $match: { owner, status: paid } }, { $group: { _id: "$payment.released", amount: { $sum: "$ownerPayout" } } }]),
    Booking.countDocuments({ owner, status: "active" }),
    Slot.aggregate([{ $match: { owner } }, { $group: { _id: "$status", n: { $sum: 1 }, rating: { $avg: "$ratingAvg" } } }]),
  ]);
  const sum = (rel) => totals.find((t) => t._id === rel)?.amount ?? 0;
  res.json({ daily, paidOut: sum(true), pendingPayout: sum(false), activeNow: active, slotsByStatus: Object.fromEntries(slots.map((s) => [s._id, s.n])) });
});

export default r;
