import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { query } from "./db.js";
import { errorHandler } from "./middleware.js";
import authRoutes from "./routes/auth.js";
import bookingRoutes from "./routes/bookings.js";
import gateRoutes from "./routes/gate.js";
import ownerRoutes from "./routes/owner.js";
import reviewRoutes from "./routes/reviews.js";
import slotRoutes from "./routes/slots.js";
import societyRoutes from "./routes/societies.js";

for (const k of ["DATABASE_URL", "JWT_SECRET"]) if (!process.env[k]) throw new Error(`Missing ${k} in .env`);

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",") }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (_req, res) => {
  let db = false;
  try { await query("SELECT 1"); db = true; } catch {}
  res.json({ ok: true, db, postgres: true, neon: true });
});
app.use("/api/auth", rateLimit({ windowMs: 15 * 60e3, limit: 50 }), authRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/societies", societyRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/gate", gateRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);

await query("SELECT 1");
app.listen(process.env.PORT || 4000, () => console.log(`ParkNest API on :${process.env.PORT || 4000} (Neon Postgres)`));
