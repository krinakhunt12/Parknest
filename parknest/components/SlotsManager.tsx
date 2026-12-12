"use client";

import { useState } from "react";

type S = { id: number; name: string; vehicle: string; cover: string; price: number; unit: string; hours: string; open: boolean };

const start: S[] = [
  { id: 1, name: "B-12", vehicle: "Car", cover: "Covered", price: 2400, unit: "month", hours: "24/7", open: true },
  { id: 2, name: "B-13", vehicle: "Car", cover: "Covered", price: 2400, unit: "month", hours: "24/7", open: true },
  { id: 3, name: "Visitor 2", vehicle: "Bike", cover: "Open", price: 30, unit: "hour", hours: "9am–9pm", open: false },
];
const field = "h-11 w-full rounded-[10px] border border-line bg-bg px-3";
const lab = "mb-1 block text-sm font-medium";

export default function SlotsManager() {
  const [slots, setSlots] = useState(start);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim();
    const price = Number(f.get("price"));
    if (!name) return setErr("Enter a slot name or number, for example B-14.");
    if (!price || price < 1) return setErr("Enter a price greater than zero.");
    setErr("");
    setSlots((s) => [...s, { id: Date.now(), name, vehicle: String(f.get("vehicle")), cover: String(f.get("cover")), price, unit: String(f.get("unit")), hours: String(f.get("hours")) || "24/7", open: true }]);
    setMsg(`${name} added. It goes live after your society approves it.`);
    e.currentTarget.reset();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <section className="card min-w-0 p-[18px]">
        <h2 className="mb-3 font-head text-lg font-semibold">Your slots ({slots.length})</h2>
        {slots.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
            <div>
              <b>{s.name}</b> <span className="pill bg-bluet text-blue">{s.vehicle}</span>
              <div className="text-sm text-mute">{s.cover} · {s.hours} · ₹{s.price.toLocaleString("en-IN")} / {s.unit}</div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-mute">
                {s.open ? "Open" : "Paused"}
                <input type="checkbox" checked={s.open} className="h-5 w-5 accent-[var(--ok)]"
                  onChange={(e) => setSlots((x) => x.map((y) => (y.id === s.id ? { ...y, open: e.target.checked } : y)))} aria-label={`Available: ${s.name}`} />
              </label>
              <button className="btn btn-alt min-h-9 px-3 py-1.5 text-sm" onClick={() => { setSlots((x) => x.filter((y) => y.id !== s.id)); setMsg(`${s.name} removed.`); }}>Remove</button>
            </div>
          </div>
        ))}
        {slots.length === 0 && <p className="py-6 text-mute">No slots yet. Add your first slot using the form.</p>}
      </section>

      <form onSubmit={add} className="card h-fit space-y-3.5 p-[18px]" noValidate>
        <h2 className="font-head text-lg font-semibold">Add a slot</h2>
        <div><label htmlFor="name" className={lab}>Slot name or number</label><input id="name" name="name" className={field} placeholder="B-14" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="vehicle" className={lab}>Vehicle</label><select id="vehicle" name="vehicle" className={field}><option>Car</option><option>Bike</option></select></div>
          <div><label htmlFor="cover" className={lab}>Cover</label><select id="cover" name="cover" className={field}><option>Covered</option><option>Open</option></select></div>
          <div><label htmlFor="price" className={lab}>Price (₹)</label><input id="price" name="price" type="number" min={1} className={field} placeholder="2000" /></div>
          <div><label htmlFor="unit" className={lab}>Per</label><select id="unit" name="unit" className={field}><option>month</option><option>day</option><option>hour</option></select></div>
        </div>
        <div><label htmlFor="hours" className={lab}>Available hours</label><input id="hours" name="hours" className={field} placeholder="24/7 or 9am–9pm" /></div>
        {err && <p role="alert" className="text-sm text-[#c0392b]">{err}</p>}
        <button className="btn w-full">Add slot</button>
        <p role="status" className="min-h-5 text-sm text-ok">{msg}</p>
      </form>
    </div>
  );
}
