import BookingsTable from "@/components/BookingsTable";

export default function BookingsPage() {
  return (
    <>
      <div className="mb-5">
        <h1 className="font-head text-2xl font-semibold md:text-3xl">Bookings</h1>
        <p className="text-mute">Every booking for your slots. Filter by status or search by driver.</p>
      </div>
      <BookingsTable />
    </>
  );
}
