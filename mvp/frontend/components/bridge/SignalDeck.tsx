"use client";

import { useRef, useState } from "react";
import { EMERGENCY_FLAGS, Flag, FLAG_MEANING, MORSE, PHONETIC } from "./signals";

const UNIT_MS = 80; // one Morse "dit"

export default function SignalDeck({ initial }: { initial: string }) {
  const [text, setText] = useState(initial);
  const [hoisted, setHoisted] = useState<string | null>(null);
  const [playing, setPlaying] = useState<number | null>(null); // index of the character being keyed
  const audio = useRef<AudioContext | null>(null);

  const chars = [...text.toUpperCase()].filter((c) => c === " " || MORSE[c]);
  const letters = chars.filter((c) => c !== " ");

  /** Key the text as Morse: 600 Hz tone via Web Audio, and highlight each character as it plays. */
  function playMorse() {
    const ctx = (audio.current ??= new AudioContext());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 600;
    gain.gain.value = 0;
    osc.connect(gain).connect(ctx.destination);
    let t = ctx.currentTime + 0.05;
    const unit = UNIT_MS / 1000;
    chars.forEach((c, i) => {
      setTimeout(() => setPlaying(i), (t - ctx.currentTime) * 1000);
      if (c === " ") return void (t += unit * 4); // word gap (7 units incl. the letter gap already added)
      for (const s of MORSE[c]) {
        gain.gain.setValueAtTime(0.25, t);
        t += s === "." ? unit : unit * 3;
        gain.gain.setValueAtTime(0, t);
        t += unit;
      }
      t += unit * 2; // letter gap (3 units)
    });
    osc.start();
    osc.stop(t);
    setTimeout(() => setPlaying(null), (t - ctx.currentTime) * 1000);
  }

  return (
    <section className="b-card flex flex-col gap-5" aria-label="Signal deck">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">ICS Flag &amp; Phonetic Translator</h2>
        <span className="b-label">International Code of Signals</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <label htmlFor="signal-text" className="sr-only">Text or callsign</label>
        <input id="signal-text" value={text} maxLength={24} onChange={(e) => setText(e.target.value)}
          placeholder="Callsign or word" autoComplete="off"
          className="min-h-11 flex-1 rounded-[10px] border border-b-border bg-b-inner px-3 font-tele text-lg font-bold uppercase tracking-widest text-b-text" />
        <button className="b-ctl" onClick={playMorse} disabled={!letters.length || playing !== null}>
          {playing !== null ? "Keying…" : "▶ Play Morse"}
        </button>
      </div>

      <div>
        <p className="b-label mb-2">Signal flags</p>
        <div className="flex min-h-[44px] flex-wrap items-end gap-2" data-testid="flag-hoist">
          {chars.map((c, i) =>
            c === " " ? <span key={i} className="w-4" /> : (
              <figure key={i} className={`flex flex-col items-center gap-1 rounded-md p-1 transition-colors duration-200 ${playing === i ? "bg-b-accent/20" : ""}`}>
                <Flag letter={c} size={54} />
                <figcaption className="font-tele text-xs font-bold">{c}</figcaption>
              </figure>
            ),
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="b-label mb-2">NATO phonetic</p>
          <p className="font-tele text-sm font-semibold leading-6" data-testid="phonetic">
            {letters.map((c) => PHONETIC[c]).join(" · ") || "-"}
          </p>
        </div>
        <div>
          <p className="b-label mb-2">Morse code</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2" data-testid="morse" aria-label={letters.map((c) => MORSE[c]).join(" ")}>
            {chars.map((c, i) =>
              c === " " ? <span key={i} className="text-b-muted">/</span> : (
                <span key={i} className="flex items-center gap-1" aria-hidden>
                  {[...MORSE[c]].map((s, j) => (
                    <span key={j} className={`h-2 rounded-full transition-colors duration-200 ${s === "." ? "w-2" : "w-6"} ${playing === i ? "bg-b-caution" : "bg-b-accent"}`} />
                  ))}
                </span>
              ),
            )}
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="b-label">Emergency flags · tap to hoist</p>
          {hoisted && (
            <p className="flex items-center gap-2 text-sm font-semibold text-b-danger" role="status">
              <span className="radar relative inline-block h-2.5 w-2.5 rounded-full bg-b-danger text-b-danger" />
              Hoisted: {hoisted}, {FLAG_MEANING[hoisted]}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {EMERGENCY_FLAGS.map((f) => (
            <button key={f} aria-pressed={hoisted === f} onClick={() => setHoisted(hoisted === f ? null : f)}
              className={`flex min-h-11 flex-col items-center gap-2 rounded-[10px] border p-3 text-center transition-colors duration-200 ease-bridge ${hoisted === f ? "border-b-danger bg-b-danger/10" : "border-b-border bg-b-inner hover:border-b-accent"}`}>
              <Flag letter={f} size={60} />
              <span className="font-tele text-xs font-bold">{f} · {PHONETIC[f]}</span>
              <span className="text-xs text-b-muted">{FLAG_MEANING[f]}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
