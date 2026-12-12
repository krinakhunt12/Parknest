"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, token, type BookingDto, type SlotDto, type StatsDto, type MeDto } from "@/lib/api";

const money = (n: number) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
const statusTone: Record<string, string> = { confirmed: "bg-bluet text-blue", active: "bg-okt text-ok", completed: "bg-[#eef2f7] text-mute", pending_payment: "bg-warnt text-warn", cancelled: "bg-[#fdebec] text-[#b42318]" };

export default function DashboardClient() {
  const [me, setMe] = useState<MeDto | null>(null);
  const [stats, setStats] = useState<StatsDto | null>(null);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "owner@parknest.test", password: "password123", role: "owner" as "owner" | "driver" });
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true); setErr("");
    try {
      const m = await api.me();
      setMe(m);
      const [s, sl, b] = await Promise.all([api.ownerStats().catch(() => null), api.mySlots().catch(() => []), api.ownerBookings().catch(() => [])]);
      setStats(s); setSlots(sl); setBookings(b);
    } catch (e: any) {
      if (token.get()) token.clear();
      setMe(null);
    } finally { setLoading(false); }
  }

  useEffect(() => { if (token.get()) load(); else setLoading(false); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      if (mode === "login") await api.login(form.email, form.password);
      else await api.register({ name: form.name, email: form.email, password: form.password, role: form.role });
      await load();
    } catch (e: any) { setErr(e.message || "Could not sign in"); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="card fade-up p-8 text-mute">Loading dashboard from API...</div>;

  if (!me) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <div className="card fade-up overflow-hidden p-0">
          <div className="bg-gradient-to-br from-[#0f2f66] via-[#1f63d1] to-[#4d8ef0] p-8 text-white">
            <div className="inline-flex rounded-full bg-white/15 px-3 py-1 text-sm">Owner dashboard</div>
            <h1 className="mt-4 font-head text-4xl font-extrabold tracking-tight">Manage slots, bookings & earnings.</h1>
            <p className="mt-3 max-w-[52ch] text-white/80">Sign in to see live data from the ParkNest Postgres API. Your slots, booking status, and payout totals are pulled in real time.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[["Live API","Postgres + Express"],["Secure auth","JWT owner access"],["Real actions","Pause/resume slots"]].map(([a,b])=> (
                <div key={a} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15"><div className="font-semibold">{a}</div><div className="text-sm text-white/75">{b}</div></div>
              ))}
            </div>
          </div>
          <div className="p-6 text-sm text-mute">Demo account after seeding: <span className="font-semibold text-ink">owner@parknest.test</span> / <span className="font-semibold text-ink">password123</span></div>
        </div>
        <form onSubmit={submit} className="card fade-up fade-delay-1 space-y-4 p-6">
          <div className="flex gap-2 rounded-xl bg-bg p-1">
            {(["login","register"] as const).map((m) => <button type="button" key={m} onClick={()=>setMode(m)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${mode===m?"bg-white text-blue shadow-sm":"text-mute"}`}>{m==="login"?"Sign in":"Create owner account"}</button>)}
          </div>
          {mode==="register" && <div><label className="mb-1 block text-sm font-medium">Name</label><input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Krina Shah" required /></div>}
          <div><label className="mb-1 block text-sm font-medium">Email</label><input className="input" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required /></div>
          <div><label className="mb-1 block text-sm font-medium">Password</label><input className="input" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required /></div>
          {err && <div className="rounded-xl bg-[#fdebec] px-3 py-2 text-sm text-[#b42318]">{err}</div>}
          <button disabled={busy} className="btn w-full">{busy?"Please wait...":mode==="login"?"Sign in to dashboard":"Create account"}</button>
          <p className="text-xs text-mute">Uses API: <code className="rounded bg-bg px-1.5 py-0.5">/api/auth/*</code>, <code className="rounded bg-bg px-1.5 py-0.5">/api/owner/stats</code>, <code className="rounded bg-bg px-1.5 py-0.5">/api/slots/mine</code>.</p>
        </form>
      </div>
    );
  }

  const max = Math.max(1, ...(stats?.daily || []).map((d) => d.earnings || 0));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 fade-up">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-bluet px-3 py-1 text-sm font-medium text-blue"><span className="h-2 w-2 rounded-full bg-ok" />Live Postgres data</div>
          <h1 className="mt-3 font-head text-3xl font-extrabold tracking-tight">Good morning, {me.name.split(" ")[0]}</h1>
          <p className="text-mute">Here’s how your slots are doing. Data loaded from the ParkNest API.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="btn btn-alt">View site</Link>
          <button className="btn btn-alt" onClick={() => { token.clear(); setMe(null); }}>Sign out</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 fade-up fade-delay-1">
        {[
          ["Earnings (7 days)", money((stats?.daily || []).reduce((a, d) => a + (d.earnings || 0), 0)), "From confirmed/active bookings"],
          ["Active bookings", String(stats?.activeNow ?? 0), "Currently active"],
          ["Paid out", money(stats?.paidOut ?? 0), "Released payouts"],
          ["Pending payout", money(stats?.pendingPayout ?? 0), "Awaiting release"],
        ].map(([label, value, note]) => (
          <div key={label} className="card p-4 transition hover:-translate-y-0.5">
            <small className="text-mute">{label}</small>
            <b className="mt-1 block font-head text-[28px] font-extrabold text-ink">{value}</b>
            <span className="text-[13px] text-ok">{note}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section id="earnings" className="card fade-up fade-delay-2 p-5">
          <div className="mb-4 flex items-center justify-between"><h3 className="font-head text-lg font-bold">Earnings (last 7 days)</h3><span className="pill bg-bluet text-blue">Owner payout</span></div>
          <div className="flex h-52 items-end gap-3">
            {(stats?.daily?.length ? stats.daily : [{_id:"No data",earnings:0}]).map((d) => (
              <div key={d._id} className="flex flex-1 flex-col items-center gap-2">
                <div className="w-full rounded-t-xl bg-gradient-to-t from-blue to-[#7eb2ff] transition-all" style={{ height: `${Math.max(8, (d.earnings / max) * 160)}px` }} />
                <div className="text-center text-[11px] text-mute"><div className="font-semibold text-ink">{d.earnings ? money(d.earnings) : "₹0"}</div><div>{String(d._id).slice(5) || "—"}</div></div>
              </div>
            ))}
          </div>
        </section>
        <section className="card fade-up fade-delay-3 p-5">
          <div className="mb-4 flex items-center justify-between"><h3 className="font-head text-lg font-bold">My slots</h3><Link href="/dashboard/slots" className="text-sm font-semibold text-blue">Manage</Link></div>
          <div className="space-y-3">
            {slots.length === 0 && <div className="rounded-xl bg-bg p-4 text-sm text-mute">No slots yet. Add one from the Slots page (API: <code>/api/slots</code>).</div>}
            {slots.slice(0,4).map((s) => (
              <div key={s._id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
                <div><div className="font-semibold">{s.label} <span className="text-mute font-normal">· {s.vehicleType}</span></div><div className="text-sm text-mute">{s.covered?"Covered":"Open"} · {money(s.pricing?.month || s.pricing?.day || s.pricing?.hour || 0)}/{s.pricing?.month?"month":s.pricing?.day?"day":"hour"}</div></div>
                <span className={`pill ${s.status==="approved"?"bg-okt text-ok":s.status==="pending"?"bg-warnt text-warn":"bg-[#eef2f7] text-mute"}`}>{s.status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card fade-up p-5">
        <div className="mb-4 flex items-center justify-between"><h3 className="font-head text-lg font-bold">Recent bookings</h3><Link href="/dashboard/bookings" className="text-sm font-semibold text-blue">View all</Link></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead><tr className="border-b border-line text-left text-[13px] text-mute">{["Vehicle","Slot","Period","Amount","Status"].map(h=><th key={h} className="px-2.5 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {bookings.length === 0 && <tr><td colSpan={5} className="px-2.5 py-8 text-center text-mute">No bookings yet. Bookings from the API will appear here.</td></tr>}
              {bookings.slice(0,6).map((b) => {
                const slot = typeof b.slot === "object" ? b.slot?.label : b.slot;
                return <tr key={b._id} className="border-b border-line last:border-0">
                  <td className="px-2.5 py-3 font-medium">{b.vehicleNumber}</td>
                  <td className="px-2.5 py-3">{slot || "—"}</td>
                  <td className="px-2.5 py-3 text-sm text-mute">{new Date(b.start).toLocaleDateString()} → {new Date(b.end).toLocaleDateString()}</td>
                  <td className="px-2.5 py-3">{money(b.total)}</td>
                  <td className="px-2.5 py-3"><span className={`pill ${statusTone[b.status] || "bg-[#eef2f7] text-mute"}`}>{b.status}</span></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
