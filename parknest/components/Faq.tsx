import { faqs } from "@/lib/data";

export default function Faq() {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-surf">
      {faqs.map(([q, a]) => (
        <details key={q} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
            {q}
            <span aria-hidden className="text-xl text-mute transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-2 max-w-[70ch] text-mute">{a}</p>
        </details>
      ))}
    </div>
  );
}
