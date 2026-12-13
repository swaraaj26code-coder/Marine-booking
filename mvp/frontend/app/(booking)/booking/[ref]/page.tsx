"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Icon from "@/components/Icon";
import StatusBadge from "@/components/StatusBadge";
import { api, day, money, when, type Booking } from "@/lib/api";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

export default function BookingPage() {
  const { ref } = useParams<{ ref: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () => api<Booking>(`/api/bookings/${ref}`).then(setBooking).catch((e) => setError(e.message)),
    [ref],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function cancel() {
    if (!booking) return;
    const msg =
      booking.status === "TICKETED"
        ? `Cancel ticketed booking? Refund follows the fare rule (${booking.fare.refund_rule}); the service fee is not refunded.`
        : "Cancel this booking?";
    if (!confirm(msg)) return;
    setBusy(true);
    setError("");
    try {
      setBooking(await api<Booking>(`/api/bookings/${ref}/cancel`, {}));
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  if (!booking)
    return (
      <div className="space-y-3">
        <p className={error ? "alert" : "muted"}>{error || "Loading booking…"}</p>
        {error && <Link href="/track" className="font-medium text-maritime hover:underline">Try another reference</Link>}
      </div>
    );

  const { fare: f, passenger: p } = booking;
  const canCancel = ["PENDING_PAYMENT", "PAID", "TICKETED"].includes(booking.status);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div>
          <p className="text-sm text-slate-500">Booked {when(booking.created_at)}</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold">Booking {booking.ref}</h1>
            <StatusBadge status={booking.status} />
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:ml-auto sm:w-auto">
          <button className="btn-ghost" onClick={load}><Icon name="refresh" className="h-4 w-4" />Refresh</button>
          {canCancel && (
            <button className="btn-ghost text-red-700 hover:border-red-200 hover:bg-red-50" onClick={cancel} disabled={busy}>Cancel booking</button>
          )}
          {booking.status === "PENDING_PAYMENT" && <Link href={`/booking/${ref}/pay`} className="btn">Pay {money(booking.amounts.total)}</Link>}
        </div>
      </div>

      {error && <p className="alert">{error}</p>}
      {booking.status === "PAID" && (
        <p className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 px-5 py-4 text-sm text-maritime">
          <Icon name="ticket" className="h-5 w-5 shrink-0" />
          Payment received. Our marine desk is issuing your ticket. You will get an email when it is ready.
        </p>
      )}

      <section className="card overflow-hidden p-0">
        <div className="relative overflow-hidden bg-navy px-6 py-6 text-white sm:px-8">
          <div className="flex items-center gap-6">
            <div>
              <p className="font-display text-3xl font-bold tabular-nums">{f.depart}</p>
              <p className="font-mono text-xs text-white/50">{f.origin}</p>
            </div>
            <div className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs text-white/60">{f.duration} · {f.stops === 0 ? "Direct" : `${f.stops} stop`}</span>
              <span className="relative h-px w-full bg-white/20">
                <Icon name="plane" className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-navy text-teal" />
              </span>
              <span className="text-xs text-white/60">{day(booking.travel_date)}</span>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl font-bold tabular-nums">{f.arrive}</p>
              <p className="font-mono text-xs text-white/50">{f.destination}</p>
            </div>
          </div>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
          <dl>
            <Row label="Flight">{f.airline} {f.flight_no}</Row>
            <Row label="Fare">{f.fare_type === "MARINE" ? "Marine" : "Public"} fare</Row>
            <Row label="Baggage">{f.baggage}</Row>
            <Row label="Changes">{f.change_rule}</Row>
            <Row label="Refunds">{f.refund_rule}</Row>
          </dl>
          {booking.ticket ? (
            <div className="rounded-2xl border border-teal/25 bg-teal/[0.05] p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#0f766e]"><Icon name="check" className="h-4 w-4" />E-ticket issued</p>
              <p className="mt-3 text-sm"><b>PNR:</b> <span className="font-mono tracking-wider">{booking.ticket.pnr}</span></p>
              <p className="mt-1 text-sm"><b>E-ticket:</b> <span className="font-mono tracking-wider">{booking.ticket.ticket_number}</span></p>
            </div>
          ) : (
            <div className="grid place-items-center rounded-2xl border border-dashed border-slate-200 p-5 text-center text-sm text-slate-400">
              Your PNR and e-ticket number appear here once issued.
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card">
          <h2 className="text-base font-semibold">Passenger</h2>
          <p className="mt-4 font-display text-lg font-semibold">{p.first_name} {p.last_name}</p>
          <p className="muted text-sm">{p.rank}{p.vessel_name && ` · ${p.vessel_name}`} · {p.nationality}</p>
          <dl className="mt-4 border-t border-slate-100 pt-3">
            <Row label="Passport"><span className="font-mono">{p.passport}</span></Row>
            {p.cdc && <Row label="CDC"><span className="font-mono">{p.cdc}</span></Row>}
            {booking.has_log && <Row label="Letter of Guarantee">Confirmed</Row>}
            <Row label="Email">{p.email}</Row>
            <Row label="Phone">{p.phone}</Row>
          </dl>
        </section>

        <section className="card">
          <h2 className="text-base font-semibold">Payment</h2>
          <dl className="mt-4">
            <Row label="Fare"><span className="tabular-nums">{money(booking.amounts.fare)}</span></Row>
            <Row label="Service fee"><span className="tabular-nums">{money(booking.amounts.service_fee)}</span></Row>
            <div className="mt-2 flex justify-between border-t border-slate-100 pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-display text-xl font-bold tabular-nums">{money(booking.amounts.total)}</dd>
            </div>
          </dl>
          {booking.payment && (
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Paid {money(booking.payment.amount)} with card ••••{booking.payment.card_last4} on {when(booking.payment.paid_at)} ({booking.payment.payment_id})
            </p>
          )}
          {booking.refund && (
            <p className="mt-3 text-sm font-medium text-[#0f766e]">Refunded {money(booking.refund.amount)} on {when(booking.refund.refunded_at)}</p>
          )}
        </section>

        <section className="card">
          <h2 className="text-base font-semibold">Status history</h2>
          <ol className="mt-5 space-y-5 border-l border-slate-200 pl-5">
            {booking.history.map((h, i) => (
              <li key={i} className="relative">
                <span className={`absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${i === booking.history.length - 1 ? "bg-teal" : "bg-slate-300"}`} />
                <StatusBadge status={h.status} />
                <p className="mt-1 text-xs text-slate-400">{when(h.at)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card p-0">
        <h2 className="px-6 pt-6 text-base font-semibold sm:px-8">Notifications sent ({booking.notifications.length})</h2>
        <ul className="mt-4 divide-y divide-slate-100">
          {[...booking.notifications].reverse().map((n) => (
            <li key={n.id} className="flex gap-4 px-6 py-4 sm:px-8">
              <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-arctic text-slate-400">
                <Icon name="mail" className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="font-medium">{n.subject}</p>
                  <time className="text-xs text-slate-400" dateTime={n.sent_at}>{when(n.sent_at)}</time>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{n.channel} to {n.to}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{n.message}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
