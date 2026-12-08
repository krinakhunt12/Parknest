"use client";

import { useState } from "react";
import { allBookings, tones } from "@/lib/data";

const tabs = ["All", "Active", "Arriving", "Pending approval", "Completed"];

export default function BookingsTable() {
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const rows = allBookings.filter((b) =>
    (tab === "All" || b.status === tab) && (b.driver + b.vehicle + b.slot).toLowerCase().includes(q.toLowerCase()));

  return (
    <section className="card min-w-0 p-[18px]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter bookings" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === t ? "bg-blue text-onblue" : "bg-bg text-mute ring-1 ring-inset ring-line"}`}>{t}</button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search driver, vehicle or slot" aria-label="Search bookings"
          className="h-10 w-full rounded-[10px] border border-line bg-bg px-3 sm:w-64" />
      </div>
      <table className="hidden w-full sm:table">
        <thead><tr className="border-b border-line text-left text-[13px] text-mute">
          {["Driver", "Vehicle", "Slot", "Period", "Amount", "Status"].map((h) => <th key={h} className="px-2.5 py-2 font-medium">{h}</th>)}
        </tr></thead>
        <tbody>{rows.map((b) => (
          <tr key={b.driver + b.period} className="border-b border-line last:border-0">
            <td className="px-2.5 py-3">{b.driver}</td><td className="px-2.5 py-3">{b.vehicle}</td><td className="px-2.5 py-3">{b.slot}</td>
            <td className="px-2.5 py-3">{b.period}</td><td className="px-2.5 py-3">{b.amount}</td>
            <td className="px-2.5 py-3"><span className={`pill ${tones[b.tone]}`}>{b.status}</span></td>
          </tr>))}</tbody>
      </table>
      <ul className="sm:hidden">{rows.map((b) => (
        <li key={b.driver + b.period} className="space-y-1 border-t border-line py-3 first:border-t-0">
          <div className="flex items-center justify-between"><b>{b.driver}</b><span className={`pill ${tones[b.tone]}`}>{b.status}</span></div>
          <div className="text-sm text-mute">{b.vehicle} · Slot {b.slot}</div>
          <div className="flex justify-between text-sm"><span className="text-mute">{b.period}</span><b>{b.amount}</b></div>
        </li>))}</ul>
      {rows.length === 0 && <p className="py-6 text-mute">No bookings match. Clear the search or pick another status.</p>}
    </section>
  );
}
