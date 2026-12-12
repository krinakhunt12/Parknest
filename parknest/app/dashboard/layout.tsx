import Logo from "@/components/Logo";
import DashNav from "@/components/DashNav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-1.5 border-r border-line bg-surf p-4 md:flex">
        <div className="px-2 pb-4"><Logo /></div>
        <DashNav variant="side" />
        <div className="mt-auto flex items-center gap-2.5 border-t border-line p-2.5">
          <div className="grid h-9 w-9 flex-none place-items-center rounded-full bg-sign font-semibold text-[#14263a]">K</div>
          <div><b>Krina Shah</b><div className="text-[13px] text-mute">Owner · Shivranjani Heights</div></div>
        </div>
      </aside>
      <main className="min-w-0 p-4 pb-24 md:p-6 md:pb-6">{children}</main>
      <DashNav variant="bottom" />
    </div>
  );
}
