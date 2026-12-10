import jwt from "jsonwebtoken";
import { ZodError } from "zod";

export const sign = (u) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

// auth() = any logged-in user; auth("owner","admin") = only those roles.
export const auth = (...roles) => (req, res, next) => {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return res.status(401).json({ error: "Login required" });
  try { req.user = jwt.verify(h.slice(7), process.env.JWT_SECRET); }
  catch { return res.status(401).json({ error: "Invalid or expired token" }); }
  if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: "Not allowed for your role" });
  next();
};

// Parsed, typed input lands on req.data.
export const validate = (schema, where = "body") => (req, _res, next) => { req.data = schema.parse(req[where]); next(); };

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) return res.status(400).json({ error: "Validation failed", issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  if (err.code === "23505" || err.code === 11000) return res.status(409).json({ error: "Already exists" });
  if (err.name === "CastError") return res.status(400).json({ error: "Invalid id" });
  console.error(err);
  res.status(500).json({ error: err.message || "Server error" });
}
