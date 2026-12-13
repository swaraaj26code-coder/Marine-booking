// Same origin everywhere: Vercel routes /api to FastAPI; next dev proxies it to localhost:8000.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export type Airport = { code: string; city: string; country: string };
export type Route = { origin: string; destination: string; label: string };
export type DocItem = { name: string; detail: string; marine_only: boolean };

export type Fare = {
  id: string;
  origin: string;
  destination: string;
  airline: string;
  flight_no: string;
  depart: string;
  arrive: string;
  duration: string;
  stops: number;
  fare_type: "MARINE" | "PUBLIC";
  price: number;
  currency: string;
  baggage: string;
  change_rule: string;
  refund_rule: string;
  refund_fee: number;
};

export type Status = "PENDING_PAYMENT" | "PAID" | "TICKETED" | "CANCELLED" | "REFUNDED";

export type Booking = {
  ref: string;
  status: Status;
  created_at: string;
  travel_date: string;
  fare: Fare;
  passenger: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    nationality: string;
    rank: string;
    vessel_name: string;
    passport: string;
    cdc: string;
  };
  has_log: boolean;
  amounts: { fare: number; service_fee: number; total: number; currency: string };
  payment: { payment_id: string; card_last4: string; amount: number; paid_at: string } | null;
  ticket: { pnr: string; ticket_number: string; issued_at: string } | null;
  refund: { amount: number; refunded_at: string } | null;
  history: { status: Status; at: string }[];
  notifications: { id: number; channel: string; to: string; subject: string; message: string; sent_at: string }[];
};

/** Calls the FastAPI backend and turns its error responses into readable messages. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(`Cannot reach the API at ${API_URL || "/api"}. Is the backend running?`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = data?.detail;
    // FastAPI sends a string for our own errors and a list for field validation errors.
    const message = Array.isArray(detail)
      ? detail.map((d: { loc: string[]; msg: string }) => `${d.loc.at(-1)}: ${d.msg}`).join("; ")
      : detail ?? `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const money = (n: number) => `$${n.toLocaleString("en-US")}`;
export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
export const day = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
export const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};
