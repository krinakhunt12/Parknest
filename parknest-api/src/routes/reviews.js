import { Router } from "express";
import { z } from "zod";
import { q } from "../db.js";
import { auth, validate } from "../middleware.js";

const r = Router();

r.post("/", auth(), validate(z.object({ bookingId: z.string().uuid(), rating: z.number().int().min(1).max(5), comment: z.string().max(500).optional() })), async (req, res) => {
  const b = (await q(`SELECT * FROM bookings WHERE id=$1 AND driver_id=$2 AND status='completed'`, [req.data.bookingId, req.user.id]))[0];
  if (!b) return res.status(404).json({ error: "Only completed bookings can be reviewed" });
  const review = (await q(
    `INSERT INTO reviews (booking_id,slot_id,from_user_id,rating,comment) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [b.id, b.slot_id, req.user.id, req.data.rating, req.data.comment || null]
  ))[0];
  const agg = (await q(`SELECT AVG(rating)::numeric(3,1) AS avg, COUNT(*)::int AS n FROM reviews WHERE slot_id=$1`, [b.slot_id]))[0];
  await q(`UPDATE slots SET rating_avg=$1, rating_count=$2 WHERE id=$3`, [agg.avg, agg.n, b.slot_id]);
  res.status(201).json({ _id: review.id, booking: review.booking_id, slot: review.slot_id, rating: review.rating, comment: review.comment });
});

r.get("/slot/:slotId", async (req, res) => {
  const rows = await q(`SELECT r.id AS _id, r.rating, r.comment, r.created_at, u.name AS from_name FROM reviews r JOIN users u ON u.id=r.from_user_id WHERE r.slot_id=$1 ORDER BY r.created_at DESC LIMIT 50`, [req.params.slotId]);
  res.json(rows.map((r) => ({ _id: r._id, rating: r.rating, comment: r.comment, createdAt: r.created_at, from: { name: r.from_name } })));
});

export default r;
