"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import { api, day, money, type Booking, type Fare } from "@/lib/api";

const SERVICE_FEE = 25; // display only; the backend (main.py SERVICE_FEE) calculates the real total
const RANKS = ["Master", "Chief Officer", "Chief Engineer", "Officer", "Engineer", "Rating", "Cadet", "Other"];

function BookForm() {
  const params = useSearchParams();
  const router = useRouter();
  const fareId = params.get("fare") ?? "";
  const date = params.get("date") ?? "";
  const [fare, setFare] = useState<Fare | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", phone: "", nationality: "", rank: RANKS[0],
    vessel_name: "", passport_number: "", cdc_number: "", has_log: false,
  });

  useEffect(() => {
    api<Fare>(`/api/fares/${fareId}`).then(setFare).catch((e) => setError(e.message));
  }, [fareId]);

  const marine = fare?.fare_type === "MARINE";
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const booking = await api<Booking>("/api/bookings", { ...form, fare_id: fareId, travel_date: date });
      router.push(`/booking/${booking.ref}/pay`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const input = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={key} className="label">{label}</label>
      <input id={key} className="field" value={form[key] as string} onChange={set(key)} {...props} />
    </div>
  );

  if (!fare) return <p className={error ? "alert" : "muted"}>{error || "Loading fare…"}</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
      <form onSubmit={submit} className="card space-y-8 sm:p-8">
        <div>
          <h1 className="text-3xl font-bold">Passenger details</h1>
          <p className="muted mt-2 text-[15px]">Enter names exactly as they appear in the passport.</p>
        </div>

        <fieldset className="space-y-4">
          <legend className="mb-4 text-sm font-semibold text-navy">Traveller</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {input("first_name", "First name(s)", { required: true, maxLength: 60 })}
            {input("last_name", "Surname", { required: true, maxLength: 60 })}
            {input("nationality", "Nationality", { required: true, minLength: 2 })}
            <div>
              <label htmlFor="rank" className="label">Rank</label>
              <select id="rank" className="field field-select" value={form.rank} onChange={set("rank")}>
                {RANKS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            {input("passport_number", "Passport number", { required: true, pattern: "[A-Za-z0-9]{5,20}" })}
            {input("vessel_name", marine ? "Vessel name" : "Vessel name (optional)", { required: marine })}
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-t border-slate-100 pt-8">
          <legend className="sr-only">Contact</legend>
          <p className="text-sm font-semibold text-navy">Contact</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {input("email", "Email (for your e-ticket)", { required: true, type: "email" })}
            {input("phone", "Mobile / WhatsApp", { required: true, placeholder: "+221 77 123 45 67", pattern: "\\+?[0-9 ]{6,20}" })}
          </div>
        </fieldset>

        {marine && (
          <fieldset className="space-y-4 rounded-2xl border border-teal/25 bg-teal/[0.04] p-5">
            <legend className="sr-only">Seafarer documents (required for marine fares)</legend>
            <p className="flex items-center gap-2 text-sm font-semibold text-navy">
              <Icon name="shield" className="h-4 w-4 text-teal" />
              Seafarer documents <span className="font-normal text-slate-500">· required for marine fares</span>
            </p>
            {input("cdc_number", "CDC / Seaman's Book number", { required: true, pattern: "[A-Za-z0-9]{3,20}" })}
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-600">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-teal" checked={form.has_log} onChange={set("has_log")} required />
              I have a Letter of Guarantee from my shipping company and will carry it with my CDC and passport.
            </label>
          </fieldset>
        )}

        {error && <p className="alert">{error}</p>}
        <div className="flex justify-end border-t border-slate-100 pt-6">
          <button className="btn w-full sm:w-auto" disabled={saving}>
            {saving ? "Saving…" : "Continue to payment"}
            {!saving && <Icon name="arrow" className="h-4 w-4" />}
          </button>
        </div>
      </form>

      <aside className="card space-y-5 lg:sticky lg:top-24">
        <div>
          <p className="text-xs font-medium text-slate-500">Your flight</p>
          <p className="mt-1 font-display text-2xl font-bold">{fare.origin} <span className="font-normal text-slate-300">→</span> {fare.destination}</p>
          <p className="muted mt-1 text-sm">{date && day(date)}</p>
        </div>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4"><dt className="muted">Flight</dt><dd>{fare.airline} {fare.flight_no}</dd></div>
          <div className="flex justify-between gap-4"><dt className="muted">Time</dt><dd className="tabular-nums">{fare.depart} – {fare.arrive}</dd></div>
          <div className="flex justify-between gap-4"><dt className="muted">Fare</dt><dd>{fare.fare_type === "MARINE" ? "Marine" : "Public"} · {fare.baggage}</dd></div>
        </dl>
        <dl className="space-y-2 border-t border-slate-100 pt-5 text-sm">
          <div className="flex justify-between"><dt className="muted">Fare</dt><dd className="tabular-nums">{money(fare.price)}</dd></div>
          <div className="flex justify-between"><dt className="muted">Service fee</dt><dd className="tabular-nums">{money(SERVICE_FEE)}</dd></div>
          <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd className="font-display text-xl font-bold tabular-nums">{money(fare.price + SERVICE_FEE)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <BookForm />
    </Suspense>
  );
}
