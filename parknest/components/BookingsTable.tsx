"use client";
import { useEffect, useState } from "react";
import { api, type BookingDto } from "@/lib/api";

const tabs = ["All", "confirmed", "active", "pending_payment", "completed", "cancelled"] as const;
const labels: Record<string,string> = { All:"All", confirmed:"Confirmed", active:"Active", pending_payment:"Pending payment", completed:"Completed", cancelled:"Cancelled" };
const tone: Record<string,string> = { confirmed:"bg-bluet text-blue", active:"bg-okt text-ok", completed:"bg-[#eef2f7] text-mute", pending_payment:"bg-warnt text-warn", cancelled:"bg-[#fdebec] text-[#b42318]" };
const money = (n:number)=>`₹${Math.round(n||0).toLocaleString("en-IN")}`;

export default function BookingsTable() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("All");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<BookingDto[]>([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.ownerBookings().then(setRows).catch((e)=>setErr(e.message||"Could not load bookings")).finally(()=>setLoading(false)); }, []);

  const filtered = rows.filter((b) => (tab === "All" || b.status === tab) && ((b.vehicleNumber||"") + " " + (typeof b.slot==="object"?b.slot?.label:"")).toLowerCase().includes(q.toLowerCase()));

  return (
    <section className="card min-w-0 p-[18px] fade-up">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter bookings" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${tab === t ? "bg-blue text-onblue shadow-sm" : "bg-bg text-mute ring-1 ring-inset ring-line hover:text-ink"}`}>{labels[t]}</button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vehicle or slot" aria-label="Search bookings"
          className="input w-full sm:w-72" />
      </div>
      {err && <div className="mb-4 rounded-xl bg-[#fdebec] px-4 py-3 text-sm text-[#b42318]">{err} (sign in on Overview first)</div>}
      {loading ? <div className="py-10 text-center text-mute">Loading bookings from API...</div> : (
        <>
          <div className="overflow-x-auto">
            <table className="hidden w-full min-w-[680px] sm:table">
              <thead><tr className="border-b border-line text-left text-[13px] text-mute">
                {["Vehicle","Slot","Start","End","Amount","Status"].map((h) => <th key={h} className="px-2.5 py-2 font-medium">{h}</th>)}
              </tr></thead>
              <tbody>{filtered.map((b) => (
                <tr key={b._id} className="border-b border-line last:border-0 hover:bg-bg/60">
                  <td className="px-2.5 py-3 font-medium">{b.vehicleNumber}</td>
                  <td className="px-2.5 py-3">{typeof b.slot==="object"?b.slot?.label:"—"}</td>
                  <td className="px-2.5 py-3 text-sm text-mute">{new Date(b.start).toLocaleString()}</td>
                  <td className="px-2.5 py-3 text-sm text-mute">{new Date(b.end).toLocaleString()}</td>
                  <td className="px-2.5 py-3 font-semibold">{money(b.total)}</td>
                  <td className="px-2.5 py-3"><span className={`pill ${tone[b.status] || "bg-[#eef2f7] text-mute"}`}>{labels[b.status] || b.status}</span></td>
                </tr>))}</tbody>
            </table>
          </div>
          <ul className="sm:hidden">{filtered.map((b) => (
            <li key={b._id} className="space-y-1 border-t border-line py-3 first:border-t-0">
              <div className="flex items-center justify-between"><b>{b.vehicleNumber}</b><span className={`pill ${tone[b.status] || "bg-[#eef2f7] text-mute"}`}>{labels[b.status] || b.status}</span></div>
              <div className="text-sm text-mute">Slot {typeof b.slot==="object"?b.slot?.label:"—"}</div>
              <div className="flex justify-between text-sm"><span className="text-mute">{new Date(b.start).toLocaleDateString()}</span><b>{money(b.total)}</b></div>
            </li>))}</ul>
          {filtered.length === 0 && <p className="py-8 text-center text-mute">No bookings match. {rows.length===0?"Bookings created via API will appear here.":""}</p>}
        </>
      )}
    </section>
  );
}
