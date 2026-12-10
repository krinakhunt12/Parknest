"use client";
import { useEffect, useState } from "react";
import { api, type SlotDto } from "@/lib/api";

type Fallback = { title: string; meta: string; price: string; unit: string };
const money = (n?: number) => (n ? `₹${n.toLocaleString("en-IN")}` : "—");

export default function LiveSlots({ fallback }: { fallback: Fallback[] }) {
  const [slots, setSlots] = useState<SlotDto[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api.searchSlots({ lat: 23.0225, lng: 72.5714, radius: 5000 })
      .then(setSlots)
      .catch((e) => setErr(e?.message || "API unavailable"));
  }, []);

  if (!slots) {
    return (
      <div className="mt-6">
        {err && <div className="mb-4 rounded-xl border border-line bg-warnt px-4 py-3 text-sm text-warn">Live API: {err}. Showing sample listings.</div>}
        <div className="grid gap-4 md:grid-cols-3">
          {fallback.map((l) => (
            <div key={l.title} className="card">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="font-head text-lg font-bold">{l.title}</h3><div className="text-sm text-mute">{l.meta}</div></div>
                <div className="text-right"><span className="font-head text-xl font-bold">{l.price}</span><div className="text-sm text-mute">{l.unit}</div></div>
              </div>
              <button className="btn btn-alt mt-4 w-full">Book this slot</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slots.length === 0) {
    return <div className="mt-6 card text-mute">No approved slots found near this location yet. Try seeding the API or listing a slot.</div>;
  }

  return (
    <div className="mt-6">
      <div className="mb-4 rounded-xl border border-line bg-okt px-4 py-3 text-sm text-ok">Live API connected · {slots.length} slot(s) loaded from /api/slots/search.</div>
      <div className="grid gap-4 md:grid-cols-3">
        {slots.slice(0, 6).map((s) => (
          <div key={s._id} className="card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-head text-lg font-bold">{s.label}</h3>
                <div className="text-sm text-mute">{s.covered ? "Covered" : "Open"} · {s.vehicleType} · {s.address || "Ahmedabad"}{s.distance ? ` · ${(s.distance/1000).toFixed(1)} km` : ""}</div>
              </div>
              <div className="text-right">
                <span className="font-head text-xl font-bold">{money(s.pricing?.month || s.pricing?.day || s.pricing?.hour)}</span>
                <div className="text-sm text-mute">/{s.pricing?.month ? "month" : s.pricing?.day ? "day" : "hour"}</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm text-mute">
              <span>Rating {s.ratingAvg?.toFixed?.(1) || "New"}</span>
              <span className="pill bg-okt text-ok">Approved</span>
            </div>
            <button className="btn btn-alt mt-4 w-full">Book this slot</button>
          </div>
        ))}
      </div>
    </div>
  );
}
