"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Compass, Readout, Rudder, Telegraph } from "@/components/bridge/Helm";
import SignalDeck from "@/components/bridge/SignalDeck";
import SmcpBuilder from "@/components/bridge/SmcpBuilder";
import VhfLog from "@/components/bridge/VhfLog";
import { dm, type BridgeState, type LogEntry, type Phrase } from "@/components/bridge/types";

const POLL_MS = 1000;

export default function BridgePage() {
  const [state, setState] = useState<BridgeState | null>(null);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [error, setError] = useState("");
  const [night, setNight] = useState(false);
  const [redShift, setRedShift] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState<Date | null>(null);

  const loadLog = useCallback(() => api<LogEntry[]>("/api/bridge/log").then(setLog), []);

  useEffect(() => {
    const poll = () =>
      api<BridgeState>("/api/bridge/state")
        .then((s) => { setState(s); setClock(new Date()); setError(""); })
        .catch((e) => setError(e.message));
    poll();
    api<Phrase[]>("/api/bridge/smcp").then(setPhrases).catch((e) => setError(e.message));
    loadLog().catch((e) => setError(e.message));
    const timers = [setInterval(poll, POLL_MS), setInterval(() => setClock(new Date()), 1000), setInterval(loadLog, 5000)];
    return () => timers.forEach(clearInterval);
  }, [loadLog]);

  async function post(path: string, body: unknown) {
    setBusy(true);
    try {
      setState(await api<BridgeState>(path, body));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const time = (d: Date | null, utc: boolean) =>
    d ? d.toLocaleTimeString("en-GB", { hour12: false, ...(utc ? { timeZone: "UTC" } : {}) }) : "--:--:--";

  return (
    <div className="bridge min-h-screen bg-b-canvas font-ui text-b-text transition-colors duration-200 ease-bridge"
      data-mode={night ? "night" : "day"} data-redshift={night && redShift ? "true" : "false"} data-testid="bridge">
      {/* Maps brightness to #FF3B30 only (R=1, G=0.23, B=0.19 × luminance). */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="redshift" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.0489 0.1645 0.0166 0 0  0.0404 0.1359 0.0137 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      <header className="sticky top-0 z-10 border-b border-b-border bg-b-card/95 backdrop-blur lg:h-14">
        <div className="flex h-full flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2 lg:flex-nowrap lg:py-0">
          <Link href="/" className="b-label hover:text-b-accent" title="Back to Marine Book">⚓</Link>
          <div className="flex items-baseline gap-3">
            <span className="text-[15px] font-bold tracking-tight" data-testid="vessel-name">{state?.vessel.name ?? "…"}</span>
            <span className="b-label">C/S <b className="font-tele text-b-text">{state?.vessel.callsign}</b></span>
            <span className="b-label">IMO <b className="font-tele text-b-text">{state?.vessel.imo}</b></span>
          </div>
          <div className="flex items-baseline gap-4 font-tele text-[13px] font-semibold tabular-nums">
            <span><span className="b-label mr-1.5">UTC</span>{time(clock, true)}</span>
            <span><span className="b-label mr-1.5">LT</span>{time(clock, false)}</span>
          </div>
          <div className="font-tele text-[13px] font-semibold tabular-nums" data-testid="position">
            <span className="b-label mr-1.5">POS</span>
            {state ? `${dm(state.lat, "N", "S", 2)}  ${dm(state.lon, "E", "W", 3)}` : "…"}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="vhf" className="b-label">VHF</label>
            <select id="vhf" value={state?.channel ?? 16} disabled={!state || busy}
              onChange={(e) => post("/api/bridge/channel", { channel: Number(e.target.value) })}
              className="min-h-11 rounded-[10px] border border-b-border bg-b-inner px-2 font-tele text-sm font-bold text-b-text">
              {(state?.channels ?? [16]).map((c) => <option key={c} value={c}>CH {String(c).padStart(2, "0")}</option>)}
            </select>
            <div className="flex rounded-[10px] border border-b-border p-0.5" role="group" aria-label="Bridge mode">
              <button className="b-ctl border-0" aria-pressed={!night} onClick={() => setNight(false)}>☀ Day</button>
              <button className="b-ctl border-0" aria-pressed={night} onClick={() => setNight(true)}>☾ Night</button>
            </div>
            <button className="b-ctl" aria-pressed={night && redShift} disabled={!night} onClick={() => setRedShift(!redShift)}
              title="Red-shift night vision (Night mode only)">
              ◐ Red
            </button>
          </div>
        </div>
      </header>

      {error && (
        <p role="alert" className="mx-4 mt-4 rounded-[10px] border border-b-danger bg-b-danger/10 px-4 py-2 text-sm font-medium text-b-danger">
          {error}
        </p>
      )}

      {!state ? (
        <p className="p-8 text-b-muted">{error ? "Start the backend, then reload." : "Connecting to bridge systems…"}</p>
      ) : (
        <main className="grid gap-4 p-4 lg:grid-cols-[35fr_65fr]">
          <div className="grid content-start gap-4">
            <Compass heading={state.heading} />
            <div className="grid grid-cols-2 gap-4">
              <Readout label="Speed over ground · SOG" value={state.sog.toFixed(1)} unit="kn" testId="sog"
                note={state.making_way} tone={state.making_way === "ASTERN" ? "text-b-caution" : "text-b-accent"} />
              <Readout label="Depth under keel · DBK" value={state.depth.toFixed(1)} unit="m" testId="depth"
                note={state.depth < 10 ? "SHALLOW" : "SAFE WATER"} tone={state.depth < 10 ? "text-b-danger" : "text-b-safe"} />
            </div>
            <Rudder angle={state.rudder} />
            <Telegraph value={state.telegraph} busy={busy} onChange={(order) => post("/api/bridge/telegraph", { order })} />
          </div>

          <div className="grid content-start gap-4 xl:grid-cols-[1.35fr_1fr]">
            <SmcpBuilder phrases={phrases} state={state} onSent={() => loadLog().catch((e) => setError(e.message))} />
            <VhfLog entries={log} channel={state.channel} />
            <SignalDeck initial={state.vessel.callsign} />
          </div>
        </main>
      )}
    </div>
  );
}
