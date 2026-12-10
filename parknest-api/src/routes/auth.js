import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { q } from "../db.js";
import { auth, sign, validate } from "../middleware.js";
import { normVehicle } from "../lib/pricing.js";

const r = Router();
const vehicle = z.string().transform(normVehicle).refine((v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v), "Use a format like GJ01AB4421");
const publicUser = (u, vehicles = []) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, society: u.society_id, vehicles });

r.post("/register", validate(z.object({
  name: z.string().min(2).max(80), email: z.string().email(), phone: z.string().regex(/^[6-9]\d{9}$/, "10-digit Indian mobile number").optional(),
  password: z.string().min(8).max(100), role: z.enum(["driver", "owner"]).default("driver"),
})), async (req, res) => {
  const { password, ...rest } = req.data;
  const hash = await bcrypt.hash(password, 10);
  const rows = await q(`INSERT INTO users (name,email,phone,password_hash,role) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,phone,role,society_id`, [rest.name, rest.email.toLowerCase(), rest.phone || null, hash, rest.role]);
  const user = rows[0];
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

r.post("/login", validate(z.object({ email: z.string().email(), password: z.string() })), async (req, res) => {
  const rows = await q(`SELECT * FROM users WHERE email=$1`, [req.data.email.toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(req.data.password, user.password_hash))) return res.status(401).json({ error: "Wrong email or password" });
  const vehicles = await q(`SELECT number,type FROM vehicles WHERE user_id=$1 ORDER BY number`, [user.id]);
  res.json({ token: sign(user), user: publicUser(user, vehicles) });
});

r.get("/me", auth(), async (req, res) => {
  const rows = await q(`SELECT id,name,email,phone,role,society_id FROM users WHERE id=$1`, [req.user.id]);
  const user = rows[0];
  if (!user) return res.status(404).json({ error: "User not found" });
  const vehicles = await q(`SELECT number,type FROM vehicles WHERE user_id=$1 ORDER BY number`, [user.id]);
  res.json(publicUser(user, vehicles));
});

r.post("/me/vehicles", auth(), validate(z.object({ number: vehicle, type: z.enum(["car", "bike"]) })), async (req, res) => {
  const exists = await q(`SELECT 1 FROM vehicles WHERE user_id=$1 AND number=$2`, [req.user.id, req.data.number]);
  if (exists.length) return res.status(409).json({ error: "Vehicle already added" });
  await q(`INSERT INTO vehicles (user_id,number,type) VALUES ($1,$2,$3)`, [req.user.id, req.data.number, req.data.type]);
  const vehicles = await q(`SELECT number,type FROM vehicles WHERE user_id=$1 ORDER BY number`, [req.user.id]);
  res.status(201).json(vehicles);
});

export default r;
