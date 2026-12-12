import Link from "next/link";
import EarningsChart from "@/components/EarningsChart";
import SlotList from "@/components/SlotList";
import { bookings, slots, stats, tones } from "@/lib/data";

const panel = "card scroll-mt-4 min-w-0 p-[18px]";
const h3 = "mb-3 flex items-center justify-between font-head text-lg font-semibold";
const td = "px-2.5 py-3";

export default function Dashboard() {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-head text-2xl font-semibold md:text-3xl">Good morning, Krina</h1>
          <p className="text-mute">Here&rsquo;s how your slots are doing this week.</p>
        </div>
        <Link href="/" className="btn btn-alt">View site</Link>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <small className="text-mute">{s.label}</small>
            <b className="mt-1 block font-head text-[26px] font-semibold tabular-nums">{s.value}</b>
            <span className="text-[13px] text-ok">{s.note}</span>
          </div>
        ))}
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <section id="earnings" className={panel}>
          <h3 className={h3}>Earnings this week <span className="pill bg-bluet text-blue">₹ after commission</span></h3>
          <EarningsChart />
        </section>
        <section id="slots" className={panel}>
          <h3 className={h3}>My slots <Link href="/dashboard/slots" className="text-sm font-semibold text-blue">Manage</Link></h3>
          <SlotList initial={slots} />
        </section>
      </div>

      <section id="bookings" className={panel}>
        <h3 className={h3}>Recent bookings <Link href="/dashboard/bookings" className="text-sm font-semibold text-blue">View all</Link></h3>
        <table className="hidden w-full sm:table">
          <thead>
            <tr className="border-b border-line text-left text-[13px] text-mute">
              {["Driver", "Vehicle", "Slot", "Period", "Amount", "Status"].map((h) => <th key={h} className="px-2.5 py-2 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.driver + b.period} className="border-b border-line last:border-0">
                <td className={td}>{b.driver}</td><td className={td}>{b.vehicle}</td>
                <td className={td}>{b.slot}</td><td className={td}>{b.period}</td>
                <td className={td}>{b.amount}</td>
                <td className={td}><span className={`pill ${tones[b.tone]}`}>{b.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="sm:hidden">
          {bookings.map((b) => (
            <li key={b.driver + b.period} className="space-y-1 border-t border-line py-3 first:border-t-0">
              <div className="flex items-center justify-between"><b>{b.driver}</b><span className={`pill ${tones[b.tone]}`}>{b.status}</span></div>
              <div className="text-sm text-mute">{b.vehicle} · Slot {b.slot}</div>
              <div className="flex justify-between text-sm"><span className="text-mute">{b.period}</span><b>{b.amount}</b></div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
