const pins = [
  { x: 120, y: 150, p: "₹30/hr" }, { x: 330, y: 110, p: "₹2,200/mo" },
  { x: 380, y: 280, p: "₹40/hr" }, { x: 90, y: 300, p: "₹25/hr" },
];
const hot = { x: 235, y: 215, p: "₹40/hr" };

// Deterministic mini QR-style pattern for the entry pass.
const qr = Array.from({ length: 49 }, (_, i) => ((i * 7 + (i >> 3) * 5) % 3 === 0 || [0, 1, 7, 6, 8, 42, 43, 49 - 7, 48, 40, 41].includes(i)));

export default function HeroMap() {
  return (
    <div className="relative mx-auto w-full max-w-[480px]">
      <svg viewBox="0 0 480 440" className="block h-auto w-full rounded-[28px] shadow-2xl ring-1 ring-white/15" role="img" aria-label="Map of nearby parking slots with prices">
        <rect width="480" height="440" fill="#12263d" />
        <rect x="150" y="300" width="110" height="80" rx="16" fill="#17405a" />
        <g stroke="#1f3f62" strokeLinecap="round" fill="none">
          <path d="M-10 110H490M-10 250H490M-10 360H490" strokeWidth="16" />
          <path d="M100 -10V450M240 -10V450M390 -10V450" strokeWidth="16" />
          <path d="M-10 420L490 40" strokeWidth="10" />
        </g>
        <g stroke="#2d5686" strokeWidth="2" strokeDasharray="8 10" fill="none"><path d="M-10 110H490M240 -10V450" /></g>
        {pins.map((a) => (
          <g key={a.p + a.x} transform={`translate(${a.x} ${a.y})`}>
            <rect x="-34" y="-34" width="68" height="26" rx="13" fill="#fff" />
            <path d="M-5 -9L0 0L5 -9Z" fill="#fff" />
            <text y="-16" textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="var(--font-jakarta), sans-serif" fill="#14263a">{a.p}</text>
          </g>
        ))}
        <g transform={`translate(${hot.x} ${hot.y})`}>
          <circle r="22" fill="#f5b700" opacity=".35" className="motion-safe:animate-ping [transform-box:fill-box] [transform-origin:center]" />
          <circle r="9" fill="#f5b700" stroke="#0b1726" strokeWidth="3" />
          <rect x="-40" y="-52" width="80" height="30" rx="15" fill="#f5b700" />
          <path d="M-6 -23L0 -13L6 -23Z" fill="#f5b700" />
          <text y="-32" textAnchor="middle" fontSize="13.5" fontWeight="600" fontFamily="var(--font-jakarta), sans-serif" fill="#14263a">{hot.p}</text>
        </g>
      </svg>

      <div className="absolute -top-4 right-3 flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-[#14263a] shadow-xl">
        <span className="h-2.5 w-2.5 rounded-full bg-[#17a34a]" /> B-12 free now · 400 m
      </div>

      <div className="absolute -bottom-8 -left-2 w-[236px] -rotate-3 rounded-2xl bg-white p-4 text-[#14263a] shadow-2xl sm:-left-8">
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-widest text-[#5b6b7c]">ENTRY PASS <span className="rounded bg-[#e3f4e9] px-1.5 py-0.5 text-[#17803d]">CONFIRMED</span></div>
        <div className="mt-1 font-head text-lg font-semibold tracking-[-0.01em]">GJ01 AB 4421</div>
        <div className="text-xs text-[#5b6b7c]">Slot B-12 · Today 9:00 – 18:00</div>
        <div className="my-3 border-t-2 border-dashed border-[#dde3ea]" />
        <div className="flex items-center justify-between">
          <div><div className="text-[11px] text-[#5b6b7c]">Gate OTP</div><div className="font-head text-2xl font-semibold tracking-[.18em] tabular-nums">4821</div></div>
          <div aria-hidden className="grid h-14 w-14 grid-cols-7 gap-px rounded bg-white p-0.5 ring-1 ring-[#dde3ea]">
            {qr.map((on, i) => <span key={i} className={on ? "bg-[#14263a]" : ""} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
