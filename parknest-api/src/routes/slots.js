import { Router } from "express";
import { z } from "zod";
import { mapSlot, query } from "../db.js";
import { auth, validate } from "../middleware.js";

const r = Router();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const pricing = z.object({ hour: z.number().positive().optional(), day: z.number().positive().optional(), month: z.number().positive().optional() })
  .refine((p) => p.hour || p.day || p.month, "Set at least one price");
const availability = z.object({ days: z.array(z.number().int().min(0).max(6)).min(1), from: time, to: time });
const body = z.object({
  society: z.string().uuid(),
  label: z.string().min(1).max(40),
  vehicleType: z.enum(["car", "bike"]),
  covered: z.boolean().default(false),
  address: z.string().max(200).optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  pricing,
  availability: availability.optional(),
});

// GET /api/slots/search?lat=&lng=&radius=3000&vehicle=car&covered=true&from=&to=
r.get("/search", validate(z.object({
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  radius: z.coerce.number().min(100).max(20000).default(3000),
  vehicle: z.enum(["car", "bike"]).optional(),
  covered: z.enum(["true", "false"]).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
}), "query"), async (req, res) => {
  const q = req.data;
  const params = [q.lat, q.lng, q.radius];
  const where = [`s.status = 'approved'`];
  if (q.vehicle) { params.push(q.vehicle); where.push(`s.vehicle_type = $${params.length}`); }
  if (q.covered) { params.push(q.covered === "true"); where.push(`s.covered = $${params.length}`); }
  if (q.from && q.to) {
    params.push(q.from, q.to);
    const fIdx = params.length - 1;
    const tIdx = params.length;
    where.push(`NOT EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.slot_id = s.id AND b.start_time < $${tIdx} AND b.end_time > $${fIdx}
        AND (b.status IN ('confirmed', 'active') OR (b.status = 'pending_payment' AND b.hold_until > now()))
    )`);
  }

  const sql = `
    SELECT * FROM (
      SELECT s.*,
        6371000 * 2 * asin(sqrt(
          power(sin(radians(s.lat - $1) / 2), 2) +
          cos(radians($1)) * cos(radians(s.lat)) * power(sin(radians(s.lng - $2) / 2), 2)
        )) AS distance
      FROM slots s
      WHERE ${where.join(" AND ")}
    ) sub
    WHERE distance <= $3
    ORDER BY distance ASC
    LIMIT 60
  `;
  const { rows } = await query(sql, params);
  res.json(rows.map(mapSlot));
});

r.get("/mine", auth("owner", "admin"), async (req, res) => {
  const { rows } = await query(`SELECT * FROM slots WHERE owner_id = $1 ORDER BY created_at DESC`, [req.user.id]);
  res.json(rows.map(mapSlot));
});

r.get("/:id", async (req, res) => {
  const { rows } = await query(`SELECT * FROM slots WHERE id = $1 AND status = 'approved'`, [req.params.id]);
  rows[0] ? res.json(mapSlot(rows[0])) : res.status(404).json({ error: "Slot not found" });
});

// New slots wait for the society committee to approve them.
r.post("/", auth("owner", "admin"), validate(body), async (req, res) => {
  const { society, label, vehicleType, covered, address, lat, lng, pricing: p, availability: avail } = req.data;
  const soc = await query(`SELECT 1 FROM societies WHERE id = $1`, [society]);
  if (!soc.rowCount) return res.status(404).json({ error: "Society not found" });

  const { rows } = await query(
    `INSERT INTO slots (owner_id, society_id, label, vehicle_type, covered, address, lat, lng, price_hour, price_day, price_month, days, available_from, available_to)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, COALESCE($12, ARRAY[0,1,2,3,4,5,6]), COALESCE($13, '00:00'), COALESCE($14, '23:59'))
     RETURNING *`,
    [req.user.id, society, label.trim(), vehicleType, covered, address ?? null, lat, lng, p.hour ?? null, p.day ?? null, p.month ?? null, avail?.days ?? null, avail?.from ?? null, avail?.to ?? null],
  );
  res.status(201).json(mapSlot(rows[0]));
});

r.patch("/:id", auth("owner", "admin"), validate(z.object({
  label: z.string().min(1).max(40),
  covered: z.boolean(),
  address: z.string().max(200),
  pricing,
  availability,
  status: z.enum(["approved", "paused"]),
}).partial()), async (req, res) => {
  const { rows: existing } = await query(`SELECT * FROM slots WHERE id = $1 AND owner_id = $2`, [req.params.id, req.user.id]);
  const slot = existing[0];
  if (!slot) return res.status(404).json({ error: "Slot not found" });
  if (req.data.status && !["approved", "paused"].includes(slot.status)) {
    return res.status(409).json({ error: "Only approved slots can be paused or resumed" });
  }

  const d = req.data;
  const { rows } = await query(
    `UPDATE slots SET
      label = COALESCE($1, label),
      covered = COALESCE($2, covered),
      address = COALESCE($3, address),
      price_hour = COALESCE($4, price_hour),
      price_day = COALESCE($5, price_day),
      price_month = COALESCE($6, price_month),
      days = COALESCE($7, days),
      available_from = COALESCE($8, available_from),
      available_to = COALESCE($9, available_to),
      status = COALESCE($10, status)
     WHERE id = $11
     RETURNING *`,
    [
      d.label?.trim() ?? null, d.covered ?? null, d.address ?? null,
      d.pricing?.hour ?? null, d.pricing?.day ?? null, d.pricing?.month ?? null,
      d.availability?.days ?? null, d.availability?.from ?? null, d.availability?.to ?? null,
      d.status ?? null, slot.id,
    ],
  );
  res.json(mapSlot(rows[0]));
});

r.delete("/:id", auth("owner", "admin"), async (req, res) => {
  const { rows: existing } = await query(`SELECT id FROM slots WHERE id = $1 AND owner_id = $2`, [req.params.id, req.user.id]);
  if (!existing[0]) return res.status(404).json({ error: "Slot not found" });
  const upcoming = await query(
    `SELECT 1 FROM bookings WHERE slot_id = $1 AND end_time > now() AND status IN ('confirmed', 'active') LIMIT 1`,
    [req.params.id],
  );
  if (upcoming.rowCount) return res.status(409).json({ error: "Slot has upcoming bookings" });
  await query(`DELETE FROM slots WHERE id = $1`, [req.params.id]);
  res.status(204).end();
});

export default r;
