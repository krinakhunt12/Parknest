import { earnings } from "@/lib/data";

const MAX = 1800;
const BASE = 180;
const H = 150;

export default function EarningsChart() {
  return (
    <svg viewBox="0 0 520 220" className="block h-auto w-full" role="img" aria-label="Daily earnings for the last 7 days">
      {[0, 600, 1200, 1800].map((v) => {
        const y = BASE - (v / MAX) * H;
        return (
          <g key={v}>
            <line x1={40} x2={515} y1={y} y2={y} stroke="var(--line)" />
            <text x={34} y={y + 4} textAnchor="end" className="fill-mute text-xs">{v ? `${v / 1000}k` : "0"}</text>
          </g>
        );
      })}
      {earnings.map((d, i) => {
        const x = 52 + i * 66;
        const h = (d.amount / MAX) * H;
        return (
          <g key={d.day}>
            <rect x={x} y={BASE - h} width={40} height={h} rx={6} fill={i === 4 ? "#f5b700" : "var(--blue)"}>
              <title>{`${d.day}: ₹${d.amount}`}</title>
            </rect>
            <text x={x + 20} y={203} textAnchor="middle" className="fill-mute text-xs">{d.day}</text>
          </g>
        );
      })}
    </svg>
  );
}
