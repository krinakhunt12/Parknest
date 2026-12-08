// Placeholder data. Replace with API calls once the backend exists.
export type Listing = { title: string; meta: string; price: string; unit: string };
export type Booking = { driver: string; vehicle: string; slot: string; period: string; amount: string; status: string; tone: "ok" | "bl" | "wait" };
export type Slot = { name: string; price: string; open: boolean };

export const listings: Listing[] = [
  { title: "B-12, Shivranjani Heights", meta: "Covered · Car · 24/7 · 0.4 km", price: "₹2,400", unit: "/ month" },
  { title: "Plot 7, Satellite Road", meta: "Open · Bike · Night only · 0.8 km", price: "₹600", unit: "/ month" },
  { title: "A-04, Prahlad Nagar Arcade", meta: "Covered · Car · 9am–9pm · 1.1 km", price: "₹40", unit: "/ hour" },
];

export const stats = [
  { label: "Earnings (7 days)", value: "₹8,420", note: "+12% vs last week" },
  { label: "Active bookings", value: "14", note: "3 start today" },
  { label: "Occupancy", value: "78%", note: "+6 points" },
  { label: "Rating", value: "4.8", note: "from 42 reviews" },
];

export const earnings = [
  { day: "Mon", amount: 900 }, { day: "Tue", amount: 1250 }, { day: "Wed", amount: 980 },
  { day: "Thu", amount: 1400 }, { day: "Fri", amount: 1620 }, { day: "Sat", amount: 1180 }, { day: "Sun", amount: 1090 },
];

export const slots: Slot[] = [
  { name: "B-12 · Car · Covered", price: "₹2,400 / month", open: true },
  { name: "B-13 · Car · Covered", price: "₹2,400 / month", open: true },
  { name: "Visitor 2 · Bike · Open", price: "₹30 / hour", open: false },
];

export const bookings: Booking[] = [
  { driver: "Rohan M.", vehicle: "GJ01 AB 4421", slot: "B-12", period: "1 Dec – 31 Dec", amount: "₹2,160", status: "Active", tone: "ok" },
  { driver: "Neha P.", vehicle: "GJ27 CD 9087", slot: "B-13", period: "Today, 9am–6pm", amount: "₹360", status: "Arriving", tone: "bl" },
  { driver: "Imran K.", vehicle: "GJ01 EF 1203", slot: "Visitor 2", period: "Tomorrow", amount: "₹120", status: "Pending approval", tone: "wait" },
  { driver: "Dev S.", vehicle: "GJ05 GH 7755", slot: "B-12", period: "1 Nov – 30 Nov", amount: "₹2,160", status: "Completed", tone: "ok" },
];

export const tones = { ok: "bg-okt text-ok", bl: "bg-bluet text-blue", wait: "bg-warnt text-warn" } as const;

export const allBookings: Booking[] = [
  ...bookings,
  { driver: "Anita R.", vehicle: "GJ01 JK 3318", slot: "B-13", period: "1 Dec – 31 Dec", amount: "₹2,160", status: "Active", tone: "ok" },
  { driver: "Kabir T.", vehicle: "GJ18 LM 6642", slot: "Visitor 2", period: "Sat, 6pm–11pm", amount: "₹150", status: "Arriving", tone: "bl" },
  { driver: "Pooja D.", vehicle: "GJ01 NP 2290", slot: "B-12", period: "Next week", amount: "₹900", status: "Pending approval", tone: "wait" },
  { driver: "Sameer V.", vehicle: "GJ27 QR 8801", slot: "B-13", period: "1 Oct – 31 Oct", amount: "₹2,160", status: "Completed", tone: "ok" },
];

export const faqs = [
  ["Is it safe to let outsiders into my society?", "Every listing needs committee approval. Drivers verify their phone number and ID, register their vehicle in advance, and get a QR code or OTP that works only during their booking."],
  ["When do owners get paid?", "The driver pays when booking. We hold the money and release it to the owner after the booking, minus our commission."],
  ["What does ParkNest charge?", "Owners pay 10% of each booking. Drivers pay a small service fee, ₹10 to ₹20. There is no listing fee during the pilot."],
  ["What if a driver overstays?", "Each booking has a grace period. After that, an overstay charge applies automatically, and repeat offenders can be blocked by the society."],
  ["Can I rent only at night or on weekends?", "Yes. Owners set their own hours, days and price, and can pause a slot at any time."],
  ["Do bikes and cars both work?", "Yes. Each slot is listed for a car or a bike, and the search filters by vehicle type."],
];

export const features = [
  ["Search by map", "Find parking near your home, office or mall. Filter by car or bike, covered or open, and 24/7 or night-only."],
  ["Flexible booking", "Book by the hour, day, month or overnight. Extend a booking from your phone."],
  ["Safe gate entry", "A time-bound QR code or OTP is matched with your registered vehicle number."],
  ["Secure payment", "Pay by UPI or card. Money is held until the booking ends, then released to the owner."],
  ["Owner dashboard", "Set price and hours, pause a slot, track bookings and see earnings in one place."],
  ["Reminders on WhatsApp", "Get booking reminders and expiry alerts so you never overstay."],
] as const;
