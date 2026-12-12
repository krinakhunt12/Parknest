import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { mapUser, query } from "../db.js";
import { auth, sign, validate } from "../middleware.js";
import { normVehicle } from "../lib/pricing.js";

const r = Router();
const vehicle = z.string().transform(normVehicle).refine((v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v), "Use a format like GJ01AB4421");

const getVehicles = async (userId) => (await query(`SELECT number, type FROM vehicles WHERE user_id = $1`, [userId])).rows;

r.post("/register", validate(z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().regex(/^[6-9]\d{9}$/, "10-digit Indian mobile number").optional(),
  password: z.string().min(8).max(100),
  role: z.enum(["driver", "owner"]).default("driver"),
})), async (req, res) => {
  const { name, email, phone, password, role } = req.data;
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (name, email, phone, password_hash, role)
     VALUES ($1, LOWER($2), $3, $4, $5)
     RETURNING *`,
    [name.trim(), email.trim(), phone ?? null, passwordHash, role],
  );
  const user = mapUser(rows[0], []);
  res.status(201).json({ token: sign(user), user });
});

r.post("/login", validate(z.object({ email: z.string().email(), password: z.string() })), async (req, res) => {
  const { rows } = await query(`SELECT * FROM users WHERE email = LOWER($1)`, [req.data.email.trim()]);
  const row = rows[0];
  if (!row || !(await bcrypt.compare(req.data.password, row.password_hash))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  const user = mapUser(row, await getVehicles(row.id));
  res.json({ token: sign(user), user });
});

r.get("/me", auth(), async (req, res) => {
  const { rows } = await query(`SELECT * FROM users WHERE id = $1`, [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: "User not found" });
  res.json(mapUser(rows[0], await getVehicles(rows[0].id)));
});

r.post("/me/vehicles", auth(), validate(z.object({ number: vehicle, type: z.enum(["car", "bike"]) })), async (req, res) => {
  const vehicles = await getVehicles(req.user.id);
  if (vehicles.some((v) => v.number === req.data.number)) return res.status(409).json({ error: "Vehicle already added" });
  await query(`INSERT INTO vehicles (user_id, number, type) VALUES ($1, $2, $3)`, [req.user.id, req.data.number, req.data.type]);
  res.status(201).json([...vehicles, req.data]);
});

export default r;
