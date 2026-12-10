import { Router } from "express";
import { z } from "zod";
import { q } from "../db.js";
import { auth, validate } from "../middleware.js";

const r = Router();

r.get("/", async (_req, res) => {
  const rows = await q(`SELECT id AS _id, name, address, city FROM societies ORDER BY name`);
  res.json(rows);
});

r.post("/", auth("society_admin", "admin"), validate(z.object({ name: z.string().min(2), address: z.string().optional(), city: z.string().optional() })), async (req, res) => {
  const rows = await q(`INSERT INTO societies (name,address,city) VALUES ($1,$2,$3) RETURNING id AS _id, name, address, city`, [req.data.name, req.data.address || null, req.data.city || null]);
  await q(`UPDATE users SET society_id=$1 WHERE id=$2`, [rows[0]._id, req.user.id]);
  res.status(201).json(rows[0]);
});

async function ownSociety(req, res, next) {
  const me = (await q(`SELECT society_id, role FROM users WHERE id=$1`, [req.user.id]))[0];
  const societyId = req.user.role === "admin" ? req.params.id : me?.society_id;
  if (String(societyId) !== String(req.params.id)) return res.status(403).json({ error: "Not your society" });
  next();
}

r.get("/:id/slots", auth("society_admin", "admin"), ownSociety, async (req, res) => {
  const status = req.query.status || "pending";
  const rows = await q(
    `SELECT s.*, u.name AS owner_name, u.phone AS owner_phone FROM slots s JOIN users u ON u.id=s.owner_id WHERE s.society_id=$1 AND s.status=$2 ORDER BY s.created_at`,
    [req.params.id, status]
  );
  res.json(rows.map((s) => ({ _id: s.id, label: s.label, vehicleType: s.vehicle_type, covered: s.covered, address: s.address, status: s.status, pricing: { hour: s.price_hour, day: s.price_day, month: s.price_month }, owner: { name: s.owner_name, phone: s.owner_phone } })));
});

r.patch("/:id/slots/:slotId/review", auth("society_admin", "admin"), ownSociety, validate(z.object({ decision: z.enum(["approve", "reject"]), note: z.string().max(300).optional() })), async (req, res) => {
  const rows = await q(`SELECT * FROM slots WHERE id=$1 AND society_id=$2`, [req.params.slotId, req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: "Slot not found" });
  const status = req.data.decision === "approve" ? "approved" : "rejected";
  const upd = await q(`UPDATE slots SET status=$1, review_note=$2 WHERE id=$3 RETURNING *`, [status, req.data.note || null, req.params.slotId]);
  const s = upd[0];
  res.json({ _id: s.id, label: s.label, status: s.status, reviewNote: s.review_note });
});

export default r;
