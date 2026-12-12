"use client";
import { useEffect, useState } from "react";
import { api, token, type SlotDto, type SocietyDto } from "@/lib/api";

const money = (n?: number) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;

export default function SlotsManager() {
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [societies, setSocieties] = useState<SocietyDto[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ label: "", vehicleType: "car", covered: "Covered", price: "2400", unit: "month", hours: "00:00-23:59", address: "Satellite, Ahmedabad", societyId: "", lat: "23.0258", lng: "72.5276" });

  async function load() {
    setLoading(true); setErr("");
    try {
      const [sl, soc] = await Promise.all([api.mySlots(), api.societies().catch(()=>[])]);
      setSlots(sl); setSocieties(soc);
      if (soc[0] && !form.societyId) setForm(f => ({ ...f, societyId: soc[0]._id }));
    } catch (e: any) { setErr(e.message || "Sign in on Overview to manage slots."); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (token.get()) load(); else { setLoading(false); setErr("Sign in on Overview to manage slots."); } }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setMsg(""); setSaving(true);
    try {
      const [from, to] = form.hours.includes("-") ? form.hours.split("-") : ["00:00","23:59"];
      const pricing: any = {}; pricing[form.unit] = Number(form.price);
      const body = { society: form.societyId, label: form.label.trim(), vehicleType: form.vehicleType, covered: form.covered === "Covered", address: form.address, lat: Number(form.lat), lng: Number(form.lng), pricing, availability: { days:[0,1,2,3,4,5,6], from: (from||"00:00").trim(), to: (to||"23:59").trim() } };
      const created = await api.createSlot(body);
      setSlots(s => [created, ...s]);
      setMsg(`${created.label} added. It will go live after society approval (status: ${created.status || "pending"}).`);
      setForm(f => ({ ...f, label: "" }));
    } catch (e: any) { setErr(e.message || "Could not add slot"); }
    finally { setSaving(false); }
  }

  async function toggle(s: SlotDto) {
    const next = s.status === "paused" ? "approved" : "paused";
    try {
      const updated = await api.updateSlot(s._id, { status: next, label: s.label, covered: s.covered, address: s.address || "", pricing: s.pricing, availability: s.availability || { days:[0,1,2,3,4,5,6], from:"00:00", to:"23:59" } });
      setSlots(x => x.map(y => y._id === s._id ? updated : y));
      setMsg(`${s.label} is now ${next}.`);
    } catch (e: any) { setErr(e.message || "Update failed (only approved slots can be paused/resumed)."); }
  }

  async function remove(id: string, label: string) {
    if (!confirm(`Remove slot ${label}?`)) return;
    try { await api.deleteSlot(id); setSlots(x => x.filter(y => y._id !== id)); setMsg(`${label} removed.`); }
    catch (e: any) { setErr(e.message || "Could not remove slot"); }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
      <section className="card min-w-0 p-[18px] fade-up">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-head text-xl font-semibold">Your slots</h2>
            <p className="text-sm text-mute">Live from Postgres via <code className="rounded bg-bg px-1.5 py-0.5">/api/slots/mine</code></p>
          </div>
          <span className="pill bg-bluet text-blue">{slots.length} total</span>
        </div>
        {loading ? <div className="py-8 text-mute">Loading slots...</div> : slots.length === 0 ? <div className="rounded-2xl border border-dashed border-line bg-bg p-8 text-center text-mute">No slots yet. Add your first slot using the form.</div> : (
          <div className="space-y-3">
            {slots.map((s) => (
              <div key={s._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-[#bfd4f5] hover:shadow-sm">
                <div>
                  <div className="flex items-center gap-2"><b className="text-lg">{s.label}</b> <span className="pill bg-bluet text-blue">{s.vehicleType}</span> <span className={`pill ${s.status==="approved"?"bg-okt text-ok":s.status==="pending"?"bg-warnt text-warn":s.status==="paused"?"bg-[#eef2f7] text-mute":"bg-[#fdebec] text-[#b42318]"}`}>{s.status}</span></div>
                  <div className="mt-1 text-sm text-mute">{s.covered?"Covered":"Open"} · {s.address || "—"} · {money(s.pricing?.month || s.pricing?.day || s.pricing?.hour)}/{s.pricing?.month?"month":s.pricing?.day?"day":"hour"}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={()=>toggle(s)} className="btn btn-alt min-h-9 px-3 py-1.5 text-sm">{s.status==="paused"?"Resume":"Pause"}</button>
                  <button onClick={()=>remove(s._id, s.label)} className="btn btn-alt min-h-9 px-3 py-1.5 text-sm text-[#b42318]">Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {msg && <p className="mt-4 rounded-xl bg-okt px-4 py-3 text-sm text-ok">{msg}</p>}
        {err && <p className="mt-4 rounded-xl bg-[#fdebec] px-4 py-3 text-sm text-[#b42318]">{err}</p>}
      </section>

      <form onSubmit={add} className="card fade-up fade-delay-1 h-fit space-y-3.5 p-[18px]">
        <div>
          <h2 className="font-head text-xl font-semibold">Add a slot</h2>
          <p className="text-sm text-mute">Creates a real slot in Postgres via API.</p>
        </div>
        <div><label className="mb-1 block text-sm font-medium">Society</label>
          <select className="input" value={form.societyId} onChange={e=>setForm({...form,societyId:e.target.value})} required>
            <option value="">Select society</option>
            {societies.map(s => <option key={s._id} value={s._id}>{s.name}{s.city?`, ${s.city}`:""}</option>)}
          </select>
          {societies.length===0 && <p className="mt-1 text-xs text-warn">No society found. Create one via POST /api/societies (or seed DB).</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2"><label className="mb-1 block text-sm font-medium">Slot label</label><input className="input" value={form.label} onChange={e=>setForm({...form,label:e.target.value})} placeholder="B-14" required /></div>
          <div><label className="mb-1 block text-sm font-medium">Vehicle</label><select className="input" value={form.vehicleType} onChange={e=>setForm({...form,vehicleType:e.target.value})}><option value="car">Car</option><option value="bike">Bike</option></select></div>
          <div><label className="mb-1 block text-sm font-medium">Cover</label><select className="input" value={form.covered} onChange={e=>setForm({...form,covered:e.target.value})}><option>Covered</option><option>Open</option></select></div>
          <div><label className="mb-1 block text-sm font-medium">Price (₹)</label><input className="input" type="number" min={1} value={form.price} onChange={e=>setForm({...form,price:e.target.value})} required /></div>
          <div><label className="mb-1 block text-sm font-medium">Per</label><select className="input" value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}><option value="month">month</option><option value="day">day</option><option value="hour">hour</option></select></div>
        </div>
        <div><label className="mb-1 block text-sm font-medium">Address</label><input className="input" value={form.address} onChange={e=>setForm({...form,address:e.target.value})} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="mb-1 block text-sm font-medium">Latitude</label><input className="input" value={form.lat} onChange={e=>setForm({...form,lat:e.target.value})} /></div>
          <div><label className="mb-1 block text-sm font-medium">Longitude</label><input className="input" value={form.lng} onChange={e=>setForm({...form,lng:e.target.value})} /></div>
        </div>
        <div><label className="mb-1 block text-sm font-medium">Available hours</label><input className="input" value={form.hours} onChange={e=>setForm({...form,hours:e.target.value})} placeholder="00:00-23:59" /></div>
        <button disabled={saving} className="btn w-full">{saving?"Saving...":"Add slot (API)"}</button>
      </form>
    </div>
  );
}
