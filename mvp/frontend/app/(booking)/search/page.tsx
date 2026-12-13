"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import SearchForm from "@/components/SearchForm";
import { api, day, money, type Fare } from "@/lib/api";

function FareCard({ f, date, saving }: { f: Fare; date: string; saving: number }) {
  const marine = f.fare_type === "MARINE";
  return (
    <article className={`card card-lift grid gap-6 p-5 sm:p-6 md:grid-cols-[1fr_auto] ${marine ? "ring-1 ring-teal/30" : ""}`}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${marine ? "bg-teal/10 text-[#0f766e]" : "bg-slate-100 text-slate-600"}`}>
            {marine ? "MARINE FARE" : "PUBLIC FARE"}
          </span>
          <span className="text-[15px] font-semibold">{f.airline}</span>
          <span className="font-mono text-xs text-slate-400">{f.flight_no}</span>
        </div>

        <div className="flex items-center gap-4">
          <div>
            <p className="font-display text-2xl font-bold tabular-nums">{f.depart}</p>
            <p className="font-mono text-xs text-slate-400">{f.origin}</p>
          </div>
          <div className="flex flex-1 flex-col items-center gap-1 px-2">
            <span className="text-xs text-slate-500">{f.duration}</span>
            <span className="relative h-px w-full bg-slate-200">
              <span className="absolute -top-[3px] left-0 h-[7px] w-[7px] rounded-full border border-slate-300 bg-white" />
              <span className="absolute -top-[3px] right-0 h-[7px] w-[7px] rounded-full bg-navy" />
            </span>
            <span className="text-xs text-slate-400">{f.stops === 0 ? "Direct" : `${f.stops} stop`}</span>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold tabular-nums">{f.arrive}</p>
            <p className="font-mono text-xs text-slate-400">{f.destination}</p>
          </div>
        </div>

        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
          <li className="flex items-center gap-1.5"><Icon name="bag" className="h-4 w-4 text-slate-400" />{f.baggage}</li>
          <li className="flex items-center gap-1.5"><Icon name="calendar" className="h-4 w-4 text-slate-400" />{f.change_rule}</li>
          <li className="flex items-center gap-1.5"><Icon name="refund" className="h-4 w-4 text-slate-400" />{f.refund_rule}</li>
        </ul>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-5 md:flex-col md:items-end md:justify-center md:border-l md:border-t-0 md:pl-8 md:pt-0">
        <div className="md:text-right">
          <p className="font-display text-[28px] font-bold leading-none tabular-nums">{money(f.price)}</p>
          {saving > 0 && <p className="mt-1.5 text-xs font-medium text-[#0f766e]">Save {money(saving)} vs public</p>}
        </div>
        <Link href={`/book?fare=${f.id}&date=${date}`} className="btn min-w-28">Book</Link>
      </div>
    </article>
  );
}

function Results() {
  const params = useSearchParams();
  const origin = params.get("origin") ?? "";
  const destination = params.get("destination") ?? "";
  const date = params.get("date") ?? "";
  const [fares, setFares] = useState<Fare[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Fare[]>(`/api/fares/search?${new URLSearchParams({ origin, destination })}`)
      .then(setFares)
      .catch((e) => setError(e.message));
  }, [origin, destination]);

  const cheapestPublic = Math.min(...(fares ?? []).filter((f) => f.fare_type === "PUBLIC").map((f) => f.price));
  const savingFor = (f: Fare) => (f.fare_type === "MARINE" && Number.isFinite(cheapestPublic) ? cheapestPublic - f.price : 0);

  return (
    <div className="space-y-8">
      <SearchForm key={`${origin}${destination}${date}`} origin={origin} destination={destination} date={date} />

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-3xl font-bold">
          {origin} <span className="font-normal text-slate-300">→</span> {destination}
        </h1>
        <p className="muted text-[15px]">{date && day(date)}{fares && ` · ${fares.length} fares`}</p>
      </div>

      {error && <p className="alert">{error}</p>}
      {!fares && !error && (
        <div className="space-y-4">
          {[0, 1].map((i) => <div key={i} className="card h-40 animate-pulse bg-white/60" />)}
        </div>
      )}
      {fares?.length === 0 && (
        <div className="card py-12 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-arctic text-slate-400"><Icon name="compass" /></span>
          <p className="mt-4 font-semibold">No fares on this route in the demo data.</p>
          <p className="mt-1 text-sm text-slate-500">
            Try a <Link href="/" className="font-medium text-maritime underline-offset-4 hover:underline">popular route</Link> such as Dakar → Las Palmas.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {fares?.map((f) => <FareCard key={f.id} f={f} date={date} saving={savingFor(f)} />)}
      </div>
      {fares?.some((f) => f.fare_type === "MARINE") && (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Icon name="shield" className="h-4 w-4 text-teal" />
          Marine fares need a CDC (seaman&apos;s book) and a Letter of Guarantee from your employer.
        </p>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <Results />
    </Suspense>
  );
}
