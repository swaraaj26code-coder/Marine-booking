"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import StatusBadge from "@/components/StatusBadge";
import { api, day, money, type Booking } from "@/lib/api";

export default function DeskPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(() => api<Booking[]>("/api/bookings").then(setBookings).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  async function act(ref: string, action: "issue" | "cancel") {
    if (action === "cancel" && !confirm(`Cancel ${ref}?`)) return;
    setBusy(ref);
    setError("");
    try {
      await api<Booking>(`/api/bookings/${ref}/${action}`, {});
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy("");
  }

  const waiting = bookings?.filter((b) => b.status === "PAID").length ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold">Marine desk</h1>
          <p className="muted mt-2 text-[15px]">
            Issue tickets for paid bookings. (No login in this demo.)
            {waiting > 0 && <span className="ml-2 font-medium text-maritime">{waiting} waiting for ticketing</span>}
          </p>
        </div>
        <button className="btn-ghost ml-auto" onClick={load}><Icon name="refresh" className="h-4 w-4" />Refresh</button>
      </div>

      {error && <p className="alert">{error}</p>}
      {bookings?.length === 0 && (
        <div className="card py-14 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-arctic text-slate-400"><Icon name="desk" /></span>
          <p className="mt-4 font-semibold">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500"><Link href="/" className="font-medium text-maritime hover:underline">Make one</Link> to see it here.</p>
        </div>
      )}

      {!!bookings?.length && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500">
                <th className="px-6 py-4 font-medium">Ref</th>
                <th className="px-4 py-4 font-medium">Passenger</th>
                <th className="px-4 py-4 font-medium">Flight</th>
                <th className="px-4 py-4 font-medium">Fare</th>
                <th className="px-4 py-4 text-right font-medium">Total</th>
                <th className="px-4 py-4 font-medium">Status</th>
                <th className="px-6 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.ref} className="transition-colors duration-150 hover:bg-arctic/70">
                  <td className="px-6 py-4 font-mono">
                    <Link href={`/booking/${b.ref}`} className="font-medium text-maritime hover:underline">{b.ref}</Link>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium">{b.passenger.first_name} {b.passenger.last_name}</p>
                    <p className="text-xs text-slate-400">{b.passenger.rank}</p>
                  </td>
                  <td className="px-4 py-4">
                    <p>{b.fare.origin} → {b.fare.destination} <span className="font-mono text-xs text-slate-400">{b.fare.flight_no}</span></p>
                    <p className="text-xs text-slate-400">{day(b.travel_date)}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-600">{b.fare.fare_type === "MARINE" ? "Marine" : "Public"}</td>
                  <td className="px-4 py-4 text-right font-medium tabular-nums">{money(b.amounts.total)}</td>
                  <td className="px-4 py-4"><StatusBadge status={b.status} /></td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-2">
                      {b.status === "PAID" && (
                        <button className="btn min-h-9 px-3 text-xs" disabled={busy === b.ref} onClick={() => act(b.ref, "issue")}>Issue ticket</button>
                      )}
                      {["PENDING_PAYMENT", "PAID", "TICKETED"].includes(b.status) && (
                        <button className="btn-ghost min-h-9 px-3 text-xs" disabled={busy === b.ref} onClick={() => act(b.ref, "cancel")}>Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
