"use client";

import { useState } from "react";
import type { Slot } from "@/lib/data";

export default function SlotList({ initial }: { initial: Slot[] }) {
  const [slots, setSlots] = useState(initial);
  const [msg, setMsg] = useState("");

  function toggle(i: number, open: boolean) {
    setSlots((s) => s.map((x, j) => (j === i ? { ...x, open } : x)));
    setMsg(`${slots[i].name.split(" · ")[0]} is now ${open ? "open for booking" : "paused"}.`);
  }

  return (
    <div>
      {slots.map((s, i) => (
        <div key={s.name} className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
          <div>
            <b>{s.name}</b>
            <div className="text-sm text-mute">{s.price}</div>
          </div>
          <label className="relative h-[26px] w-11 flex-none">
            <input
              type="checkbox" checked={s.open} onChange={(e) => toggle(i, e.target.checked)}
              aria-label={`Available: ${s.name}`}
              className="peer absolute inset-0 z-10 m-0 cursor-pointer opacity-0"
            />
            <span className="absolute inset-0 rounded-full bg-line transition peer-checked:bg-ok peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-blue after:absolute after:left-[3px] after:top-[3px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-[18px]" />
          </label>
        </div>
      ))}
      <p role="status" className="mt-2 min-h-6 text-sm text-ok">{msg}</p>
    </div>
  );
}
