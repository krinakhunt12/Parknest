import SlotsManager from "@/components/SlotsManager";

export default function SlotsPage() {
  return (
    <>
      <div className="mb-5">
        <h1 className="font-head text-2xl font-semibold md:text-3xl">Slots</h1>
        <p className="text-mute">Set your price and hours, pause a slot, or add a new one.</p>
      </div>
      <SlotsManager />
    </>
  );
}
