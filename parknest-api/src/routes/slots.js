import { Router } from "express";
import { z } from "zod";
import { q } from "../db.js";
import { auth, validate } from "../middleware.js";

const r = Router();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const pricing = z.object({ hour: z.number().positive().optional(), day: z.number().positive().optional(), month: z.number().positive().optional() })
  .refine((p) => p.hour || p.day || p.month, "Set at least one price");
const availability = z.object({ days: z.array(z.number().int().min(0).max(6)).min(1), from: time, to: time });
const body = z.object({
  society: z.string().uuid(), label: z.string().min(1).max(40), vehicleType: z.enum(["car", "bike"]), covered: z.boolean().default(false),
  address: z.string().max(200).optional(), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180),
  pricing, availability: availability.optional(), photos: z.array(z.string().url()).max(6).optional(),
});

const mapSlot = (s) => ({
  _id: s.id, owner: s.owner_id, society: s.society_id, label: s.label, vehicleType: s.vehicle_type, covered: s.covered,
  address: s.address, location: { type: "Point", coordinates: [Number(s.lng), Number(s.lat)] },
  pricing: { hour: s.price_hour ?? undefined, day: s.price_day ?? undefined, month: s.price_month ?? undefined },
  availability: { days: s.days, from: s.available_from, to: s.available_to },
  status: s.status, ratingAvg: Number(s.rating_avg), ratingCount: s.rating_count, distance: s.distance_m != null ? Number(s.distance_m) : undefined,
});

r.get("/search", validate(z.object({
  lat: z.coerce.number(), lng: z.coerce.number(), radius: z.coerce.number().min(100).max(20000).default(3000),
  vehicle: z.enum(["car", "bike"]).optional(), covered: z.enum(["true", "false"]).optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(),
}), "query"), async (req, res) => {
  const qd = req.data;
  const params = [qd.lat, qd.lng, qd.radius];
  let where = `status='approved' AND (6371000 * acos(least(1, greatest(-1, cos(radians($1)) * cos(radians(lat)) * cos(radians(lng) - radians($2)) + sin(radians($1)) * sin(radians(lat)))))) <= $3`;
  if (qd.vehicle) { params.push(qd.vehicle); where += ` AND vehicle_type=$${params.length}`; }
  if (qd.covered) { params.push(qd.covered === "true"); where += ` AND covered=$${params.length}`; }
  let sql = `SELECT *, (6371000 * acos(least(1, greatest(-1, cos(radians($1)) * cos(radians(lat)) * cos(radians(lng) - radians($2)) + sin(radians($1)) * sin(radians(lat)))))) AS distance_m FROM slots WHERE ${where}`;
  if (qd.from && qd.to) {
    params.push(qd.from.toISOString(), qd.to.toISOString());
    const a = params.length - 1, b = params.length;
    sql += ` AND NOT EXISTS (SELECT 1 FROM bookings bk WHERE bk.slot_id=slots.id AND bk.start_time < $${b}::timestamptz AND bk.end_time > $${a}::timestamptz AND (bk.status IN ('confirmed','active') OR (bk.status='pending_payment' AND bk.hold_until > NOW())))`;
  }
  sql += ` ORDER BY distance_m ASC LIMIT 60`;
  const rows = await q(sql, params);
  res.json(rows.map(mapSlot));
});

r.get("/mine", auth("owner", "admin"), async (req, res) => {
  const rows = await q(`SELECT * FROM slots WHERE owner_id=$1 ORDER BY created_at DESC`, [req.user.id]);
  res.json(rows.map(mapSlot));
});

r.get("/:id", async (req, res) => {
  const rows = await q(`SELECT * FROM slots WHERE id=$1 AND status='approved'`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "Slot not found" });
  res.json(mapSlot(rows[0]));
});

r.post("/", auth("owner", "admin"), validate(body), async (req, res) => {
  const { lat, lng, pricing: p, availability: a, ...rest } = req.data;
  const soc = await q(`SELECT id FROM societies WHERE id=$1`, [rest.society]);
  if (!soc[0]) return res.status(404).json({ error: "Society not found" });
  const av = a || { days: [0,1,2,3,4,5,6], from: "00:00", to: "23:59" };
  const rows = await q(
    `INSERT INTO slots (owner_id,society_id,label,vehicle_type,covered,address,lat,lng,price_hour,price_day,price_month,days,available_from,available_to)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
    [req.user.id, rest.society, rest.label, rest.vehicleType, rest.covered ?? false, rest.address || null, lat, lng, p.hour ?? null, p.day ?? null, p.month ?? null, av.days, av.from, av.to]
  );
  res.status(201).json(mapSlot(rows[0]));
});

r.patch("/:id", auth("owner", "admin"), validate(z.object({
  label: z.string().min(1).max(40), covered: z.boolean(), address: z.string().max(200), pricing, availability,
  status: z.enum(["approved", "paused"]),
}).partial()), async (req, res) => {
  const rows = await q(`SELECT * FROM slots WHERE id=$1 AND owner_id=$2`, [req.params.id, req.user.id]);
  const slot = rows[0];
  if (!slot) return res.status(404).json({ error: "Slot not found" });
  if (req.data.status && !["approved", "paused"].includes(slot.status)) return res.status(409).json({ error: "Only approved slots can be paused or resumed" });
  const p = req.data.pricing || { hour: slot.price_hour, day: slot.price_day, month: slot.price_month };
  const av = req.data.availability || { days: slot.days, from: slot.available_from, to: slot.available_to };
  const updated = await q(
    `UPDATE slots SET label=$1, covered=$2, address=$3, price_hour=$4, price_day=$5, price_month=$6, days=$7, available_from=$8, available_to=$9, status=COALESCE($10,status) WHERE id=$11 RETURNING *`,
    [req.data.label ?? slot.label, req.data.covered ?? slot.covered, req.data.address ?? slot.address, p.hour ?? null, p.day ?? null, p.month ?? null, av.days, av.from, av.to, req.data.status ?? null, req.params.id]
  );
  res.json(mapSlot(updated[0]));
});

r.delete("/:id", auth("owner", "admin"), async (req, res) => {
  const rows = await q(`SELECT * FROM slots WHERE id=$1 AND owner_id=$2`, [req.params.id, req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: "Slot not found" });
  const busy = await q(`SELECT 1 FROM bookings WHERE slot_id=$1 AND end_time > NOW() AND status IN ('confirmed','active') LIMIT 1`, [req.params.id]);
  if (busy.length) return res.status(409).json({ error: "Slot has upcoming bookings" });
  await q(`DELETE FROM slots WHERE id=$1`, [req.params.id]);
  res.status(204).end();
});

export default r;
