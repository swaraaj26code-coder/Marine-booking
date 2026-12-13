"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, tomorrow, type Airport } from "@/lib/api";
import Icon from "./Icon";

type Props = { origin?: string; destination?: string; date?: string };

export default function SearchForm({ origin = "DSS", destination = "LPA", date }: Props) {
  const router = useRouter();
  const [airports, setAirports] = useState<Airport[]>([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ origin, destination, date: date ?? tomorrow() });

  useEffect(() => {
    api<Airport[]>("/api/airports").then(setAirports).catch((e) => setError(e.message));
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.origin === form.destination) return setError("Origin and destination must be different.");
    router.push(`/search?${new URLSearchParams(form)}`);
  }

  // Render after airports load, so the date defaults come from the browser's clock, not the build's.
  if (!airports.length)
    return (
      <div className="card flex min-h-[104px] items-center text-sm text-slate-500">
        {error || <span className="h-2 w-40 animate-pulse rounded-full bg-slate-100" />}
      </div>
    );

  const select = (key: "origin" | "destination") => (
    <select
      id={key}
      className="field field-select"
      value={form[key]}
      onChange={(e) => {
        setError("");
        setForm({ ...form, [key]: e.target.value });
      }}
    >
      {airports.map((a) => (
        <option key={a.code} value={a.code}>
          {a.city} ({a.code})
        </option>
      ))}
    </select>
  );

  return (
    <form onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-[1fr_1fr_200px_auto] lg:items-end">
      <div>
        <label htmlFor="origin" className="label">From</label>
        {select("origin")}
      </div>
      <div>
        <label htmlFor="destination" className="label">To</label>
        {select("destination")}
      </div>
      <div>
        <label htmlFor="date" className="label">Travel date</label>
        <input
          id="date"
          type="date"
          className="field"
          min={tomorrow()}
          required
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
        />
      </div>
      <button className="btn">
        <Icon name="search" className="h-4 w-4" />
        Search fares
      </button>
      {error && <p className="text-sm text-red-700 sm:col-span-2 lg:col-span-4">{error}</p>}
    </form>
  );
}
