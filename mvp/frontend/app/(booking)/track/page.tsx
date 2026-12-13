"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { WaveTexture } from "@/components/Ocean";
import { api, type Booking } from "@/lib/api";

export default function TrackPage() {
  const router = useRouter();
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function find(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const booking = await api<Booking>(`/api/bookings/${encodeURIComponent(ref.trim())}`);
      router.push(`/booking/${booking.ref}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-[60vh] place-items-center">
      <form onSubmit={find} className="card relative w-full max-w-md space-y-6 overflow-hidden pb-20 sm:p-8 sm:pb-20">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy text-teal">
          <Icon name="ticket" />
        </span>
        <div>
          <h1 className="text-3xl font-bold">Find my booking</h1>
          <p className="muted mt-2 text-[15px]">Enter the reference from your confirmation email.</p>
        </div>
        <div>
          <label htmlFor="ref" className="label">Booking reference</label>
          <input id="ref" className="field font-mono uppercase tracking-wider" placeholder="MB-1001" required value={ref}
            onChange={(e) => setRef(e.target.value)} />
        </div>
        {error && <p className="alert">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Searching…" : "Find booking"}</button>
        <WaveTexture />
      </form>
    </div>
  );
}
