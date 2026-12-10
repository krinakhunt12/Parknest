import { Router } from "express";
import { q } from "../db.js";
import { auth } from "../middleware.js";

const r = Router();

r.get("/stats", auth("owner", "admin"), async (req, res) => {
  const owner = req.user.id;
  const daily = await q(
    `SELECT to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS _id,
            SUM(owner_payout)::int AS earnings, COUNT(*)::int AS bookings
     FROM bookings
     WHERE owner_id=$1 AND status IN ('confirmed','active','completed') AND created_at >= NOW() - INTERVAL '7 days'
     GROUP BY 1 ORDER BY 1`, [owner]
  );
  const totals = await q(
    `SELECT payout_released AS released, COALESCE(SUM(owner_payout),0)::int AS amount
     FROM bookings WHERE owner_id=$1 AND status IN ('confirmed','active','completed') GROUP BY payout_released`, [owner]
  );
  const active = await q(`SELECT COUNT(*)::int AS n FROM bookings WHERE owner_id=$1 AND status='active'`, [owner]);
  const slots = await q(`SELECT status, COUNT(*)::int AS n FROM slots WHERE owner_id=$1 GROUP BY status`, [owner]);
  const sum = (rel) => totals.find((t) => t.released === rel)?.amount ?? 0;
  res.json({ daily, paidOut: sum(true), pendingPayout: sum(false), activeNow: active[0]?.n ?? 0, slotsByStatus: Object.fromEntries(slots.map((s) => [s.status, s.n])) });
});

export default r;
