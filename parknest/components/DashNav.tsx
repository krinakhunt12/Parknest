"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { label: "Overview", href: "/dashboard", icon: "⌂" },
  { label: "Slots", href: "/dashboard/slots", icon: "P" },
  { label: "Bookings", href: "/dashboard/bookings", icon: "☰" },
  { label: "Earnings", href: "/dashboard#earnings", icon: "₹" },
];

export default function DashNav({ variant }: { variant: "side" | "bottom" }) {
  const path = usePathname();
  const isOn = (href: string) => !href.includes("#") && (href === "/dashboard" ? path === href : path.startsWith(href));

  if (variant === "bottom") {
    return (
      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surf/95 px-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur md:hidden">
        {items.map((n) => (
          <Link key={n.label} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={`flex-1 rounded-xl py-1.5 text-center text-xs ${isOn(n.href) ? "bg-bluet font-semibold text-blue" : "text-mute"}`}>
            <span aria-hidden className="block text-lg">{n.icon}</span>
            {n.label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      {items.map((n) => (
        <Link key={n.label} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition ${isOn(n.href) ? "bg-bluet text-blue shadow-sm" : "text-mute hover:bg-bg hover:text-ink"}`}>
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-white text-center text-sm ring-1 ring-line">{n.icon}</span>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
