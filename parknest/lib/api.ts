// Small typed client for the ParkNest API. Set NEXT_PUBLIC_API_URL in .env.local.
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(public status: number, message: string, public issues?: { path: string; message: string }[]) { super(message); }
}

export const token = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem("pn_token")),
  set: (t: string) => localStorage.setItem("pn_token", t),
  clear: () => localStorage.removeItem("pn_token"),
};

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const t = token.get();
  const res = await fetch(BASE + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}), ...init.headers },
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong", data.issues);
  return data as T;
}
const post = <T,>(p: string, body: unknown) => call<T>(p, { method: "POST", body: JSON.stringify(body) });
const patch = <T,>(p: string, body: unknown) => call<T>(p, { method: "PATCH", body: JSON.stringify(body) });

export type Role = "driver" | "owner" | "society_admin" | "guard" | "admin";
export type SlotDto = { _id: string; label: string; vehicleType: "car" | "bike"; covered: boolean; address?: string; pricing: { hour?: number; day?: number; month?: number }; distance?: number; ratingAvg: number; status?: string };
export type BookingDto = { _id: string; slot: { label: string } | string; vehicleNumber: string; start: string; end: string; total: number; ownerPayout: number; status: string; otp?: string; qrToken?: string };

export const api = {
  login: (email: string, password: string) => post<{ token: string }>("/auth/login", { email, password }).then((r) => (token.set(r.token), r)),
  register: (b: { name: string; email: string; password: string; role: "driver" | "owner" }) => post<{ token: string }>("/auth/register", b).then((r) => (token.set(r.token), r)),
  searchSlots: (q: Record<string, string | number>) => call<SlotDto[]>("/slots/search?" + new URLSearchParams(Object.entries(q).map(([k, v]) => [k, String(v)]))),
  mySlots: () => call<SlotDto[]>("/slots/mine"),
  createSlot: (b: unknown) => post<SlotDto>("/slots", b),
  updateSlot: (id: string, b: unknown) => patch<SlotDto>(`/slots/${id}`, b),
  quote: (b: unknown) => post<{ total: number; amount: number; userFee: number }>("/bookings/quote", b),
  book: (b: unknown) => post<BookingDto>("/bookings", b),
  pay: (id: string, method: "upi" | "card") => post<BookingDto>(`/bookings/${id}/pay`, { method }),
  myBookings: () => call<BookingDto[]>("/bookings/mine"),
  ownerBookings: () => call<BookingDto[]>("/bookings/owner"),
  ownerStats: () => call<{ daily: { _id: string; earnings: number }[]; paidOut: number; pendingPayout: number; activeNow: number }>("/owner/stats"),
};
