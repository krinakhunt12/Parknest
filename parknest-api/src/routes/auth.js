import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models.js";
import { auth, sign, validate } from "../middleware.js";
import { normVehicle } from "../lib/pricing.js";

const r = Router();
const vehicle = z.string().transform(normVehicle).refine((v) => /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/.test(v), "Use a format like GJ01AB4421");
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, society: u.society, vehicles: u.vehicles });

r.post("/register", validate(z.object({
  name: z.string().min(2).max(80), email: z.string().email(), phone: z.string().regex(/^[6-9]\d{9}$/, "10-digit Indian mobile number").optional(),
  password: z.string().min(8).max(100), role: z.enum(["driver", "owner"]).default("driver"),
})), async (req, res) => {
  const { password, ...rest } = req.data;
  const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

r.post("/login", validate(z.object({ email: z.string().email(), password: z.string() })), async (req, res) => {
  const user = await User.findOne({ email: req.data.email });
  if (!user || !(await bcrypt.compare(req.data.password, user.passwordHash))) return res.status(401).json({ error: "Wrong email or password" });
  res.json({ token: sign(user), user: publicUser(user) });
});

r.get("/me", auth(), async (req, res) => res.json(publicUser(await User.findById(req.user.id))));

r.post("/me/vehicles", auth(), validate(z.object({ number: vehicle, type: z.enum(["car", "bike"]) })), async (req, res) => {
  const user = await User.findById(req.user.id);
  if (user.vehicles.some((v) => v.number === req.data.number)) return res.status(409).json({ error: "Vehicle already added" });
  user.vehicles.push(req.data);
  await user.save();
  res.status(201).json(user.vehicles);
});

export default r;
