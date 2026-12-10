import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { errorHandler } from "./middleware.js";
import { dbHealth, initDb } from "./db.js";
import authRoutes from "./routes/auth.js";
import bookingRoutes from "./routes/bookings.js";
import gateRoutes from "./routes/gate.js";
import ownerRoutes from "./routes/owner.js";
import reviewRoutes from "./routes/reviews.js";
import slotRoutes from "./routes/slots.js";
import societyRoutes from "./routes/societies.js";

for (const k of ["JWT_SECRET", "DATABASE_URL"]) {
  if (!process.env[k]) console.warn(`Missing ${k} in .env`);
}

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",") || "http://localhost:3000" }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (_req, res) => {
  let db = false;
  try { await dbHealth(); db = true; } catch {}
  res.json({ ok: true, db, postgres: true });
});
app.get("/api/neon/health", async (_req, res, next) => { try { res.json(await dbHealth()); } catch (e) { next(e); } });
app.use("/api/auth", rateLimit({ windowMs: 15 * 60e3, limit: 100 }), authRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/societies", societyRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/gate", gateRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);

const port = process.env.PORT || 4000;
await initDb();
app.listen(port, () => console.log(`ParkNest API (Postgres) on :${port}`));
