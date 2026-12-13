"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Icon, { type IconName } from "@/components/Icon";
import { OceanBackdrop } from "@/components/Ocean";
import SearchForm from "@/components/SearchForm";
import { api, tomorrow, type DocItem, type Route } from "@/lib/api";

const BENEFITS: [IconName, string, string][] = [
  ["bag", "Up to 40 kg baggage", "Marine fares usually include 2 × 23 kg, enough for a full contract."],
  ["calendar", "Flexible dates", "Vessel ETA moved? Marine fares change dates for little or no fee."],
  ["refund", "Refundable", "Cancel with a small fee instead of losing the whole fare."],
  ["arrow", "One-way pricing", "Sign on and sign off on different dates without paying for a return."],
];

export default function Home() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<Route[]>("/api/routes/popular"), api<DocItem[]>("/api/documents")])
      .then(([r, d]) => {
        setRoutes(r);
        setDocs(d);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden rounded-2xl px-6 pb-8 pt-14 sm:px-10 sm:pt-20 lg:px-12">
        <OceanBackdrop />
        <div className="relative max-w-2xl">
          <p className="text-sm font-medium text-teal">Crew travel, simplified</p>
          <h1 className="mt-3 text-[34px] font-bold leading-[1.1] text-white sm:text-5xl">
            Flights for seafarers joining or leaving a vessel
          </h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/70">
            Compare marine fares with public fares, book, pay and get your e-ticket. All in one place.
          </p>
        </div>
        <div className="relative mt-12 sm:mt-16">
          <SearchForm />
        </div>
        {error && <p className="alert relative mt-4">{error}</p>}
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Popular crew-change routes</h2>
            <p className="muted mt-1 text-[15px]">Sample fares for tomorrow, one tap away.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {routes.map((r) => (
            <Link
              key={r.label}
              href={`/search?origin=${r.origin}&destination=${r.destination}&date=${tomorrow()}`}
              className="card card-lift group flex items-center justify-between p-5"
            >
              <span>
                <span className="block font-display text-lg font-semibold tracking-tight">{r.label}</span>
                <span className="mt-1 block font-mono text-xs tracking-wider text-slate-400">{r.origin} · {r.destination}</span>
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-arctic text-slate-400 transition duration-200 ease-ocean group-hover:bg-teal/10 group-hover:text-teal">
                <Icon name="arrow" className="h-[18px] w-[18px]" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold">Why marine fares</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(([icon, title, text]) => (
            <div key={title} className="card">
              <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-maritime/[0.08] text-maritime">
                <Icon name={icon} />
              </span>
              <h3 className="mt-5 text-[15px] font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-2xl font-bold">Documents to carry</h2>
          <p className="muted mt-2 text-[15px] leading-relaxed">
            Requirements vary by airline and country. Always check before you travel.
          </p>
        </div>
        <ul className="card divide-y divide-slate-100 p-0">
          {docs.map((d) => (
            <li key={d.name} className="flex items-start gap-4 px-6 py-4">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal/10 text-teal">
                <Icon name={d.marine_only ? "shield" : "file"} className="h-4 w-4" />
              </span>
              <span className="flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{d.name}</span>
                  {d.marine_only && (
                    <span className="rounded-full bg-maritime/[0.08] px-2 py-0.5 text-[11px] font-medium text-maritime">Marine fares</span>
                  )}
                </span>
                <span className="mt-0.5 block text-sm text-slate-500">{d.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
