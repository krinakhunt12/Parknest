"use client";
import { useEffect, useState } from "react";
import { api, type SlotDto } from "@/lib/api";

type Fallback = { title: string; meta: string; price: string; unit: string };
const money = (n?: number) => (n ? `₹${n.toLocaleString("en-IN")}` : "—");

export default function LiveSlots({ fallback }: { fallback: Fallback[] }) {
  const [slots, setSlots] = useState<SlotDto[] | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.searchSlots({ lat: 23.0225, lng: 72.5714, radius: 5000 })
      .then(setSlots)
      .catch((e) => setErr(e?.message || "API unavailable"))
      .finally(() => setLoading(false));
  }, []);

  const list = slots && slots.length > 0 ? slots.slice(0, 6) : null;

  return (
    <div className="mt-8">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${list ? "bg-okt text-ok" : err ? "bg-warnt text-warn" : "bg-bluet text-blue"}`}>
          <span className={`h-2 w-2 rounded-full ${list ? "bg-ok" : err ? "bg-warn" : "bg-blue animate-pulse"}`} />
          {loading ? "Connecting to ParkNest API..." : list ? `Live from Postgres API · ${slots!.length} slot(s) found` : err ? `Live API unavailable (${err}) · showing sample listings` : "No live slots yet · showing sample listings"}
        </span>
        <span className="text-sm text-mute">Search radius: 5 km around Satellite</span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {(list ? list : fallback).map((item, i) => {
          const s = list ? (item as SlotDto) : null;
          const f = !list ? (item as Fallback) : null;
          const title = s ? s.label : f!.title;
          const meta = s ? `${s.covered ? "Covered" : "Open"} · ${s.vehicleType === "car" ? "Car" : "Bike"} · ${s.address || "Ahmedabad"}${s.distance ? ` · ${(s.distance / 1000).toFixed(1)} km` : ""}` : f!.meta;
          const price = s ? money(s.pricing?.month || s.pricing?.day || s.pricing?.hour) : f!.price;
          const unit = s ? `/${s.pricing?.month ? "month" : s.pricing?.day ? "day" : "hour"}` : f!.unit;
          return (
            <div key={s ? s._id : title} className="card fade-up group relative overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(31,99,209,.12)]" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="absolute right-0 top-0 h-24 w-24 -translate-y-8 translate-x-8 rounded-full bg-bluet transition group-hover:scale-125" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.12em] text-blue">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue" /> Verified slot
                  </div>
                  <h3 className="font-head text-xl font-bold text-ink">{title}</h3>
                  <div className="mt-1 text-sm text-mute">{meta}</div>
                </div>
                <div className="rounded-xl bg-bg px-3 py-2 text-right">
                  <span className="block font-head text-xl font-extrabold text-blue">{price}</span>
                  <div className="text-xs text-mute">{unit}</div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-mute">Rating {s?.ratingAvg ? Number(s.ratingAvg).toFixed(1) : "New"} · {s?.status || "approved"}</span>
                <span className="pill bg-okt text-ok">Available</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a href="#how" className="btn btn-alt min-h-10 text-sm">How booking works</a>
                <LinkLike />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LinkLike() {
  return <a href="/dashboard" className="btn min-h-10 text-sm">Book / Manage</a>;
}
