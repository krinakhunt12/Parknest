export const COMMISSION = 0.1;        // taken from the owner
export const USER_FEE = 15;           // flat fee added for the driver, in rupees
export const GRACE_MIN = 15;          // free minutes after booking end
export const HOLD_MIN = 10;           // unpaid booking holds the slot this long
export const normVehicle = (v) => String(v).toUpperCase().replace(/[\s-]/g, "");

export function quote(slot, start, end) {
  const hrs = (end - start) / 36e5;
  const p = slot.pricing || {};
  let unit, amount;
  if (p.month && hrs >= 720) { unit = "month"; amount = Math.ceil(hrs / 720) * p.month; }
  else if (p.day && hrs >= 24) { unit = "day"; amount = Math.ceil(hrs / 24) * p.day; }
  else if (p.hour) { unit = "hour"; amount = Math.ceil(hrs) * p.hour; }
  else if (p.day) { unit = "day"; amount = Math.ceil(hrs / 24) * p.day; }
  else if (p.month) { unit = "month"; amount = Math.ceil(hrs / 720) * p.month; }
  else return null;
  const ownerFee = Math.round(amount * COMMISSION);
  return { unit, amount, ownerFee, userFee: USER_FEE, total: amount + USER_FEE, ownerPayout: amount - ownerFee };
}

const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const mins = (d) => d.getHours() * 60 + d.getMinutes();

// Is the whole booking inside the owner's available hours? Uses server time zone (set TZ).
export function withinHours(slot, start, end) {
  const a = slot.availability;
  if (!a || (a.from === "00:00" && a.to === "23:59" && a.days.length === 7)) return true;
  if (!a.days.includes(start.getDay())) return false;
  if (end - start >= 864e5) return false;
  const f = toMin(a.from), t = toMin(a.to), s = mins(start), e = mins(end);
  return f <= t ? s >= f && e <= t && start.toDateString() === end.toDateString() : s >= f || e <= t;
}
