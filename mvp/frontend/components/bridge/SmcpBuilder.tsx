"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { speak } from "./signals";
import { MARKERS, MARKER_STYLE, type BridgeState, type LogEntry, type Marker, type Phrase } from "./types";

const CATEGORIES = ["Distress/Safety", "Navigation/Maneuvering", "Port Operations", "Pilotage"];
const VAR = /\[([^\]]+)\]/g;

export default function SmcpBuilder({ phrases, state, onSent }: {
  phrases: Phrase[]; state: BridgeState; onSent: () => void;
}) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [marker, setMarker] = useState<Marker | null>(null);
  const [phraseId, setPhraseId] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  const inCategory = phrases.filter((p) => p.category === category);
  const shown = inCategory.filter((p) => !marker || p.marker === marker);
  const phrase = shown.find((p) => p.id === phraseId) ?? shown[0];

  // Defaults come from live telemetry until the officer types their own value.
  const defaults: Record<string, string> = {
    "Vessel Name": state.vessel.name,
    Course: String(Math.round(state.heading) % 360).padStart(3, "0"),
    Speed: state.sog.toFixed(1),
    Bearing: "045",
    "Distance in NM": "2.5",
    Time: "1430",
    Draft: "8.2",
  };
  const valueOf = (name: string) => values[name] ?? defaults[name] ?? "";
  const finalText = phrase ? phrase.text.replace(VAR, (_, name: string) => valueOf(name) || `[${name}]`) : "";

  function pickCategory(c: string) {
    setCategory(c);
    setMarker(null);
    setPhraseId(null);
    setStatus(null);
  }

  async function transmit() {
    if (!phrase) return;
    const distress = phrase.marker === "MAYDAY" || phrase.marker === "PAN-PAN";
    if (distress && !confirm(`Transmit ${phrase.marker} on VHF channel ${state.channel}?`)) return;
    setSending(true);
    setStatus(null);
    try {
      const r = await api<{ reply: LogEntry }>("/api/bridge/transmit", { marker: phrase.marker, category, text: finalText });
      setStatus({ ok: true, text: `Transmitted on CH ${state.channel}. Reply from ${r.reply.speaker}.` });
      onSent();
    } catch (e) {
      setStatus({ ok: false, text: (e as Error).message });
    }
    setSending(false);
  }

  // Template rendered with inline inputs; the same variable shares one value everywhere it appears.
  const parts = phrase ? phrase.text.split(VAR) : [];

  return (
    <section className="b-card flex flex-col gap-4" aria-label="SMCP phrase builder">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">IMO SMCP Builder</h2>
        <span className="b-label">Standard Marine Communication Phrases</span>
      </div>

      <div role="tablist" aria-label="Phrase category" className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button key={c} role="tab" aria-selected={c === category} className="b-ctl" onClick={() => pickCategory(c)}>{c}</button>
        ))}
      </div>

      <div>
        <p className="b-label mb-2">Message marker</p>
        <div className="flex flex-wrap gap-2">
          {MARKERS.map((m) => {
            const available = inCategory.some((p) => p.marker === m);
            return (
              <button key={m} className="b-ctl font-tele text-xs" aria-pressed={marker === m} disabled={!available}
                onClick={() => { setMarker(marker === m ? null : m); setPhraseId(null); }}>
                {m}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2" role="radiogroup" aria-label="Phrase template">
        {shown.map((p) => (
          <button key={p.id} role="radio" aria-checked={p.id === phrase?.id}
            onClick={() => { setPhraseId(p.id); setStatus(null); }}
            className={`flex min-h-11 items-start gap-3 rounded-[10px] border p-3 text-left text-sm transition-colors duration-200 ease-bridge ${p.id === phrase?.id ? "border-b-accent bg-b-accent/10" : "border-b-border bg-b-inner hover:border-b-accent"}`}>
            <span className={`b-pill shrink-0 ${MARKER_STYLE[p.marker]}`}>{p.marker}</span>
            <span className="line-clamp-2 text-b-muted">{p.text}</span>
          </button>
        ))}
      </div>

      {phrase && (
        <div className="rounded-[10px] border border-b-border bg-b-inner p-4">
          <p className="b-label mb-2">Edit variables</p>
          <p className="text-[15px] leading-9" data-testid="phrase-editor">
            {parts.map((part, i) =>
              i % 2 === 0 ? <span key={i}>{part}</span> : (
                <input key={i} aria-label={part} value={valueOf(part)} size={Math.max(valueOf(part).length, 3)}
                  onChange={(e) => setValues({ ...values, [part]: e.target.value })}
                  className="mx-0.5 rounded-md border border-b-accent/50 bg-b-card px-1.5 py-0.5 font-tele text-sm font-semibold text-b-accent" />
              ),
            )}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button className={`b-ctl px-5 ${phrase?.marker === "MAYDAY" ? "!border-b-danger !bg-b-danger !text-white" : "!border-b-accent !bg-b-accent !text-b-on-accent"}`}
          onClick={transmit} disabled={!phrase || sending}>
          {sending ? "Transmitting…" : `Transmit phrase · CH ${state.channel}`}
        </button>
        <button className="b-ctl" onClick={() => speak(finalText)} disabled={!phrase}>🔊 Radio readout</button>
        {status && (
          <p role="status" className={`text-sm font-medium ${status.ok ? "text-b-safe" : "text-b-danger"}`}>{status.text}</p>
        )}
      </div>
    </section>
  );
}
