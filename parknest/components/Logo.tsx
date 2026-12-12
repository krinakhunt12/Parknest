import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 font-head text-xl font-semibold tracking-[-0.02em] text-ink">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue font-head text-lg font-semibold text-onblue shadow-[0_8px_18px_rgba(31,99,209,.28)] ring-2 ring-inset ring-sign/70 transition group-hover:-translate-y-0.5">P</span>
      <span>Park<span className="text-blue">Nest</span></span>
    </Link>
  );
}
