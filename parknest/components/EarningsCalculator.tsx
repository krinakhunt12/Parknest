"use client";

import { useState } from "react";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

function Range({ id, label, value, min, max, step, show, set }: {
  id: string; label: string; value: number; min: number; max: number; step: number; show: string; set: (n: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm"><label htmlFor={id} className="font-medium">{label}</label><b>{show}</b></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="w-full accent-[var(--blue)]" />
    </div>
  );
}

export default function EarningsCalculator() {
  const [slots, setSlots] = useState(5);
  const [price, setPrice] = useState(2000);
  const [occ, setOcc] = useState(70);
  const gross = (slots * price * occ) / 100;
  const net = gross * 0.9;

  return (
    <div className="grid gap-6 rounded-3xl border border-line bg-surf p-5 md:grid-cols-2 md:p-8">
      <div className="space-y-5">
        <Range id="s" label="Empty slots" value={slots} min={1} max={50} step={1} show={String(slots)} set={setSlots} />
        <Range id="p" label="Monthly price per slot" value={price} min={500} max={5000} step={100} show={inr(price)} set={setPrice} />
        <Range id="o" label="Slots booked on average" value={occ} min={10} max={100} step={5} show={`${occ}%`} set={setOcc} />
      </div>
      <div className="rounded-2xl bg-bluet p-5" aria-live="polite">
        <div className="text-sm text-mute">You could earn each month</div>
        <div className="font-head text-4xl font-semibold tabular-nums text-blue">{inr(net)}</div>
        <dl className="mt-4 space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-mute">Booking value</dt><dd>{inr(gross)}</dd></div>
          <div className="flex justify-between"><dt className="text-mute">ParkNest commission (10%)</dt><dd>− {inr(gross * 0.1)}</dd></div>
          <div className="flex justify-between border-t border-line pt-1.5 font-semibold"><dt>Per year</dt><dd>{inr(net * 12)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-mute">An illustration only. Real earnings depend on demand in your area.</p>
      </div>
    </div>
  );
}
