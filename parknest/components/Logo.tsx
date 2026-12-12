import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-head text-xl font-semibold tracking-[-0.02em]">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue font-head text-lg font-semibold text-onblue ring-2 ring-inset ring-sign">P</span>
      ParkNest
    </Link>
  );
}
