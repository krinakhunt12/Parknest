import { Router } from "express";
import { z } from "zod";
import { mapSlot, query, withTx } from "../db.js";
import { auth, validate } from "../middleware.js";

const r = Router();

r.get("/", async (_req, res) => {
  const { rows } = await query(`SELECT id AS _id, id, name, address, city FROM societies ORDER BY name ASC`);
  res.json(rows);
});

r.post("/", auth("society_admin", "admin"), validate(z.object({
  name: z.string().min(2),
  address: z.string().optional(),
  city: z.string().optional(),
})), async (req, res) => {
  const society = await withTx(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO societies (name, address, city) VALUES ($1, $2, $3) RETURNING *`,
      [req.data.name.trim(), req.data.address ?? null, req.data.city ?? null],
    );
    await client.query(`UPDATE users SET society_id = $1 WHERE id = $2`, [rows[0].id, req.user.id]);
    return rows[0];
  });
  res.status(201).json({ _id: society.id, ...society });
});

// The committee only manages its own society.
async function ownSociety(req, res, next) {
  const { rows } = await query(`SELECT society_id FROM users WHERE id = $1`, [req.user.id]);
  req.societyId = req.user.role === "admin" ? req.params.id : rows[0]?.society_id;
  if (req.societyId !== req.params.id) return res.status(403).json({ error: "Not your society" });
  next();
}

r.get("/:id/slots", auth("society_admin", "admin"), ownSociety, async (req, res) => {
  const status = String(req.query.status || "pending");
  const { rows } = await query(
    `SELECT s.*, u.name AS owner_name, u.phone AS owner_phone
     FROM slots s
     JOIN users u ON u.id = s.owner_id
     WHERE s.society_id = $1 AND s.status = $2
     ORDER BY s.created_at ASC`,
    [req.params.id, status],
  );
  res.json(rows.map((row) => ({ ...mapSlot(row), owner: { _id: row.owner_id, name: row.owner_name, phone: row.owner_phone } })));
});

r.patch("/:id/slots/:slotId/review", auth("society_admin", "admin"), ownSociety, validate(z.object({
  decision: z.enum(["approve", "reject"]),
  note: z.string().max(300).optional(),
})), async (req, res) => {
  const status = req.data.decision === "approve" ? "approved" : "rejected";
  const { rows } = await query(
    `UPDATE slots SET status = $1, review_note = $2
     WHERE id = $3 AND society_id = $4
     RETURNING *`,
    [status, req.data.note ?? null, req.params.slotId, req.params.id],
  );
  if (!rows[0]) return res.status(404).json({ error: "Slot not found" });
  res.json(mapSlot(rows[0]));
});

export default r;
