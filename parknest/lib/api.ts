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
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(init.headers || {}) },
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (data as any).error ?? "Something went wrong", (data as any).issues);
  return data as T;
}
const post = <T,>(p: string, body: unknown) => call<T>(p, { method: "POST", body: JSON.stringify(body) });
const patch = <T,>(p: string, body: unknown) => call<T>(p, { method: "PATCH", body: JSON.stringify(body) });
const del = <T,>(p: string) => call<T>(p, { method: "DELETE" });

export type SlotDto = { _id: string; label: string; vehicleType: "car" | "bike"; covered: boolean; address?: string; pricing: { hour?: number; day?: number; month?: number }; distance?: number; ratingAvg: number; status?: string; availability?: { from: string; to: string; days: number[] } };
export type BookingDto = { _id: string; slot: { label?: string; address?: string; _id?: string } | string; vehicleNumber: string; start: string; end: string; total: number; ownerPayout: number; status: string; otp?: string; qrToken?: string; created_at?: string };
export type StatsDto = { daily: { _id: string; earnings: number; bookings?: number }[]; paidOut: number; pendingPayout: number; activeNow: number; slotsByStatus?: Record<string, number> };
export type MeDto = { id: string; name: string; email: string; role: string; vehicles?: { number: string; type: string }[] };
export type SocietyDto = { _id: string; name: string; address?: string; city?: string };

export const api = {
  register: (b: { name: string; email: string; password: string; role: "driver" | "owner"; phone?: string }) => post<{ token: string; user: MeDto }>("/auth/register", b).then((r) => { token.set(r.token); return r; }),
  login: (email: string, password: string) => post<{ token: string; user: MeDto }>("/auth/login", { email, password }).then((r) => { token.set(r.token); return r; }),
  me: () => call<MeDto>("/auth/me"),
  searchSlots: (q: Record<string, string | number>) => call<SlotDto[]>("/slots/search?" + new URLSearchParams(Object.entries(q).map(([k, v]) => [k, String(v)]))),
  mySlots: () => call<SlotDto[]>("/slots/mine"),
  createSlot: (b: unknown) => post<SlotDto>("/slots", b),
  updateSlot: (id: string, b: unknown) => patch<SlotDto>(`/slots/${id}`, b),
  deleteSlot: (id: string) => del<void>(`/slots/${id}`),
  ownerBookings: () => call<BookingDto[]>("/bookings/owner"),
  ownerStats: () => call<StatsDto>("/owner/stats"),
  societies: () => call<SocietyDto[]>("/societies"),
  health: () => call<{ ok: boolean; db: boolean; postgres: boolean }>("/health"),
};
