import { Router } from "express";
import { query } from "../db.js";
import { auth } from "../middleware.js";

const r = Router();

// Numbers for the owner dashboard.
r.get("/stats", auth("owner", "admin"), async (req, res) => {
  const ownerId = req.user.id;
  const since = new Date(Date.now() - 7 * 864e5);

  const [dailyRes, totalsRes, activeRes, slotsRes] = await Promise.all([
    query(
      `SELECT to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS _id,
              COALESCE(SUM(owner_payout), 0)::float8 AS earnings,
              COUNT(*)::int AS bookings
       FROM bookings
       WHERE owner_id = $1 AND status IN ('confirmed', 'active', 'completed') AND created_at >= $2
       GROUP BY 1
       ORDER BY 1 ASC`,
      [ownerId, since],
    ),
    query(
      `SELECT COALESCE(payout_released, false) AS released,
              COALESCE(SUM(owner_payout), 0)::float8 AS amount
       FROM bookings
       WHERE owner_id = $1 AND status IN ('confirmed', 'active', 'completed')
       GROUP BY 1`,
      [ownerId],
    ),
    query(`SELECT COUNT(*)::int AS n FROM bookings WHERE owner_id = $1 AND status = 'active'`, [ownerId]),
    query(`SELECT status, COUNT(*)::int AS n FROM slots WHERE owner_id = $1 GROUP BY status`, [ownerId]),
  ]);

  const sum = (rel) => totalsRes.rows.find((t) => t.released === rel)?.amount ?? 0;
  res.json({
    daily: dailyRes.rows,
    paidOut: sum(true),
    pendingPayout: sum(false),
    activeNow: activeRes.rows[0]?.n ?? 0,
    slotsByStatus: Object.fromEntries(slotsRes.rows.map((s) => [s.status, s.n])),
  });
});

export default r;
