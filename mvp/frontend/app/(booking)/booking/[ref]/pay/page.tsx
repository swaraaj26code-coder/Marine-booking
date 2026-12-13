"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { api, day, money, type Booking } from "@/lib/api";

const TEST_CARDS = [
  ["4242 4242 4242 4242", "succeeds"],
  ["4000 0000 0000 0002", "is declined"],
];

export default function PayPage() {
  const { ref } = useParams<{ ref: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [card, setCard] = useState({ card_name: "", card_number: "", expiry: "", cvc: "" });

  useEffect(() => {
    api<Booking>(`/api/bookings/${ref}`).then(setBooking).catch((e) => setError(e.message));
  }, [ref]);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setPaying(true);
    setError("");
    try {
      await api<Booking>(`/api/bookings/${ref}/pay`, card);
      router.push(`/booking/${ref}`);
    } catch (err) {
      setError((err as Error).message);
      setPaying(false);
    }
  }

  if (!booking) return <p className={error ? "alert" : "muted"}>{error || "Loading booking…"}</p>;
  if (booking.status !== "PENDING_PAYMENT")
    return (
      <div className="card max-w-md">
        <p>This booking does not need payment.</p>
        <Link href={`/booking/${ref}`} className="mt-2 inline-block font-medium text-maritime hover:underline">View booking {ref}</Link>
      </div>
    );

  const f = booking.fare;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
      <form onSubmit={pay} className="card space-y-6 sm:p-8">
        <div>
          <p className="text-sm font-medium text-slate-500">Secure checkout · {booking.ref}</p>
          <h1 className="mt-1 text-3xl font-bold tabular-nums">Pay {money(booking.amounts.total)}</h1>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-arctic p-4 text-sm">
          <p className="font-medium text-navy">Simulated payment. Do not enter a real card.</p>
          <p className="mt-0.5 text-slate-500">Test cards (any future expiry, any CVC):</p>
          <ul className="mt-3 space-y-1.5">
            {TEST_CARDS.map(([n, result]) => (
              <li key={n} className="flex items-center gap-3">
                <button type="button" onClick={() => setCard({ ...card, card_number: n })}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-navy transition hover:border-teal">
                  {n}
                </button>
                <span className="text-slate-500">{result}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="card_name" className="label">Name on card</label>
            <input id="card_name" className="field" required minLength={2} value={card.card_name}
              onChange={(e) => setCard({ ...card, card_name: e.target.value })} />
          </div>
          <div>
            <label htmlFor="card_number" className="label">Card number</label>
            <div className="relative">
              <Icon name="card" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
              <input id="card_number" className="field pl-11 font-mono tracking-wide" required inputMode="numeric" autoComplete="off"
                placeholder="4242 4242 4242 4242" value={card.card_number}
                onChange={(e) => setCard({ ...card, card_number: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="expiry" className="label">Expiry (MM/YY)</label>
              <input id="expiry" className="field font-mono" required placeholder="12/30" pattern="(0[1-9]|1[0-2])/[0-9]{2}"
                value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} />
            </div>
            <div>
              <label htmlFor="cvc" className="label">CVC</label>
              <input id="cvc" className="field font-mono" required inputMode="numeric" pattern="[0-9]{3,4}" autoComplete="off"
                value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} />
            </div>
          </div>
        </div>

        {error && <p className="alert">{error}</p>}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
          <Link href={`/booking/${ref}`} className="btn-ghost">Pay later</Link>
          <button className="btn" disabled={paying}>{paying ? "Processing…" : `Pay ${money(booking.amounts.total)}`}</button>
        </div>
      </form>

      <aside className="card space-y-5 lg:sticky lg:top-24">
        <div>
          <p className="text-xs font-medium text-slate-500">Booking {booking.ref}</p>
          <p className="mt-1 font-display text-2xl font-bold">{f.origin} <span className="font-normal text-slate-300">→</span> {f.destination}</p>
          <p className="muted mt-1 text-sm">{day(booking.travel_date)} · {f.airline} {f.flight_no}</p>
        </div>
        <p className="flex items-center gap-2 text-sm">
          <Icon name="user" className="h-4 w-4 text-slate-400" />
          {booking.passenger.first_name} {booking.passenger.last_name}
        </p>
        <dl className="space-y-2 border-t border-slate-100 pt-5 text-sm">
          <div className="flex justify-between"><dt className="muted">Fare</dt><dd className="tabular-nums">{money(booking.amounts.fare)}</dd></div>
          <div className="flex justify-between"><dt className="muted">Service fee</dt><dd className="tabular-nums">{money(booking.amounts.service_fee)}</dd></div>
          <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd className="font-display text-xl font-bold tabular-nums">{money(booking.amounts.total)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
