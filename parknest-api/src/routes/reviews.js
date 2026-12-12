import { Router } from "express";
import { z } from "zod";
import { query, withTx } from "../db.js";
import { auth, validate } from "../middleware.js";

const r = Router();

r.post("/", auth(), validate(z.object({
  bookingId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
})), async (req, res) => {
  const out = await withTx(async (client) => {
    const { rows: bRows } = await client.query(
      `SELECT id, slot_id FROM bookings WHERE id = $1 AND driver_id = $2 AND status = 'completed'`,
      [req.data.bookingId, req.user.id],
    );
    const b = bRows[0];
    if (!b) return { status: 404, body: { error: "Only completed bookings can be reviewed" } };

    const { rows: rRows } = await client.query(
      `INSERT INTO reviews (booking_id, slot_id, from_user_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [b.id, b.slot_id, req.user.id, req.data.rating, req.data.comment ?? null],
    );

    const { rows: aggRows } = await client.query(
      `SELECT ROUND(AVG(rating)::numeric, 1)::float8 AS avg, COUNT(*)::int AS n FROM reviews WHERE slot_id = $1`,
      [b.slot_id],
    );
    await client.query(
      `UPDATE slots SET rating_avg = $1, rating_count = $2 WHERE id = $3`,
      [aggRows[0].avg ?? 0, aggRows[0].n ?? 0, b.slot_id],
    );
    return { status: 201, body: rRows[0] };
  });
  res.status(out.status).json(out.body);
});

r.get("/slot/:slotId", async (req, res) => {
  const { rows } = await query(
    `SELECT r.id AS _id, r.id, r.booking_id AS booking, r.slot_id AS slot, r.rating, r.comment, r.created_at AS "createdAt",
            json_build_object('_id', u.id, 'name', u.name) AS "from"
     FROM reviews r
     JOIN users u ON u.id = r.from_user_id
     WHERE r.slot_id = $1
     ORDER BY r.created_at DESC
     LIMIT 50`,
    [req.params.slotId],
  );
  res.json(rows);
});

export default r;
