import Link from "next/link";
import Logo from "@/components/Logo";
import HeroMap from "@/components/HeroMap";
import Faq from "@/components/Faq";
import EarningsCalculator from "@/components/EarningsCalculator";
import LiveSlots from "@/components/LiveSlots";
import { features, listings } from "@/lib/data";

const steps = [
  ["1", "Search on the map", "Filter by car or bike, covered or open, and 24/7 or night-only. See real distance and price before you book."],
  ["2", "Book and pay", "Choose hourly, daily or monthly. Payment is held safely until your booking ends, with a clear price breakdown."],
  ["3", "Show your code at the gate", "The guard checks your QR code or OTP against the vehicle number you registered. Entry and exit are logged."],
];
const trust = [
  ["Committee approval", "Listings go live only after the society secretary approves them, so only real resident slots appear."],
  ["ID and vehicle checks", "Every driver verifies their ID and registers a vehicle in advance. Gate checks match the vehicle number."],
  ["Ratings both ways", "Owners and drivers review each other after every booking. Repeat issues can be blocked by the society."],
];
const stats = [
  ["10 min", "to list a slot"],
  ["10%", "owner commission only"],
  ["â‚¹15", "flat driver service fee"],
  ["24/7", "booking & gate support"],
];
const field = "h-11 w-full rounded-[10px] border border-line bg-bg px-3";
const label = "mb-0.5 ml-1 block text-xs text-mute";
const h2 = "mb-2.5 font-head text-[clamp(26px,3.6vw,38px)] font-semibold tracking-[-0.025em]";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden gap-6 font-medium text-mute md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#find" className="hover:text-ink">Find parking</a>
            <a href="#earn" className="hover:text-ink">For owners</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </nav>
          <div className="flex gap-2.5">
            <Link href="/dashboard" className="btn btn-alt hidden sm:inline-flex">Owner login</Link>
            <a href="#owners" className="btn">List your slot</a>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#0b1726] text-white">
        <div aria-hidden className="absolute inset-0 opacity-50 [background-image:linear-gradient(#ffffff14_1px,transparent_1px),linear-gradient(90deg,#ffffff14_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_30%_40%,#000,transparent_75%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm ring-1 ring-white/15">
              <span className="h-2 w-2 rounded-full bg-sign" /> Now piloting in Ahmedabad
            </span>
            <h1 className="mt-5 font-head text-[clamp(34px,5.6vw,58px)] font-semibold leading-[1.08] tracking-[-0.03em]">
              Somewhere nearby, a parking slot is <span className="text-sign underline decoration-sign/40 decoration-4 underline-offset-[6px]">sitting empty.</span>
            </h1>
            <p className="mb-7 mt-5 max-w-[48ch] text-lg text-white/75">
              Rent it for an hour, a night or a month. Every slot belongs to a society that has approved it, and every car is checked at the gate.
            </p>
            <form className="grid gap-2.5 rounded-2xl bg-surf p-3.5 text-ink shadow-2xl sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
              <div className="sm:col-span-2 lg:col-span-1">
                <label htmlFor="q" className={label}>Where do you need parking?</label>
                <input id="q" className={field} placeholder="Area, office or mall" defaultValue="Satellite, Ahmedabad" />
              </div>
              <div>
                <label htmlFor="vt" className={label}>Vehicle</label>
                <select id="vt" className={field}><option>Car</option><option>Bike</option></select>
              </div>
              <div>
                <label htmlFor="du" className={label}>Duration</label>
                <select id="du" className={field} defaultValue="Monthly"><option>Hourly</option><option>Daily</option><option>Monthly</option><option>Overnight</option></select>
              </div>
              <a href="#find" className="btn self-end sm:col-span-2 lg:col-span-1">Search</a>
            </form>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/70">
              {["Society-approved slots", "QR or OTP at the gate", "Pay by UPI or card"].map((t) => (
                <span key={t} className="flex items-center gap-2"><span aria-hidden className="text-sign">âœ“</span>{t}</span>
              ))}
              <a href="#earn" className="font-semibold text-sign hover:underline">Own a slot? See what it earns â†’</a>
            </div>
          </div>
          <HeroMap />
        </div>
        <div className="border-t border-white/10 bg-[#0f1d30]">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-5 py-5 text-white sm:grid-cols-4">
            {stats.map(([v, l]) => (
              <div key={l}><div className="font-head text-2xl font-extrabold text-sign">{v}</div><div className="text-sm text-white/70">{l}</div></div>
            ))}
          </div>
        </div>
      </section>

      <section id="find" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className={h2}>Slots available near you</h2>
        <p className="mb-7 max-w-[56ch] text-mute">Every listing is approved by its society and shows hours, cover and price before you book.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {listings.map((l) => (
            <div key={l.title} className="card">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="font-head text-lg font-bold">{l.title}</h3><div className="text-sm text-mute">{l.meta}</div></div>
                <div className="text-right"><span className="font-head text-xl font-bold">{l.price}</span><div className="text-sm text-mute">{l.unit}</div></div>
              </div>
              <Link href="/" className="btn btn-alt mt-4 w-full">Book this slot</Link>
            </div>
          ))}
        </div>
        <LiveSlots fallback={listings} />
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className={h2}>How it works</h2>
        <p className="mb-7 text-mute">Three steps from search to gate.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map(([n, t, d]) => (
            <div key={n} className="card">
              <div className="mb-3.5 grid h-10 w-10 place-items-center rounded-xl bg-bluet font-semibold tabular-nums text-blue">{n}</div>
              <h3 className="mb-1.5 font-head text-lg font-semibold">{t}</h3><p className="text-mute">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className={h2}>Built for trust</h2>
        <p className="mb-7 max-w-[56ch] text-mute">Outsiders entering a society is the main worry, so we start there.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {trust.map(([t, d]) => (
            <div key={t} className="card"><h3 className="mb-1.5 font-head text-lg font-semibold">{t}</h3><p className="text-mute">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className={h2}>Everything you need to park and to earn</h2>
        <p className="mb-7 max-w-[56ch] text-mute">One platform for drivers, owners and society committees.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([t, d]) => (
            <div key={t} className="card"><h3 className="mb-1.5 font-head text-lg font-semibold">{t}</h3><p className="text-mute">{d}</p></div>
          ))}
        </div>
      </section>

      <section id="earn" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className={h2}>See what your empty slots could earn</h2>
        <p className="mb-7 max-w-[56ch] text-mute">Move the sliders to match your society or flat. Owners pay 10% of each booking, and nothing to list.</p>
        <EarningsCalculator />
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-5 py-14">
        <h2 className={h2}>Questions we hear most</h2>
        <p className="mb-7 text-mute">Short answers about safety, payments and rules.</p>
        <Faq />
      </section>

      <section id="owners" className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-ink p-6 text-bg sm:p-9">
          <div>
            <h2 className="font-head text-[clamp(26px,3.6vw,38px)] font-semibold tracking-[-0.025em]">Have an empty slot?</h2>
            <p className="mt-1.5 opacity-80">List it in two minutes. You set the price and hours. We pay you after each booking.</p>
          </div>
          <Link href="/dashboard" className="btn btn-sign">List your slot</Link>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-sm text-mute">
        <div className="mx-auto max-w-6xl px-5">Â© 2026 ParkNest. Currently piloting in one neighbourhood.</div>
      </footer>
    </>
  );
}

