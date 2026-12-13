"use client";

import { useEffect, useRef } from "react";
import { speak } from "./signals";
import { MARKER_STYLE, type LogEntry } from "./types";

const SPEAKER_STYLE: Record<string, string> = {
  BRIDGE: "bg-b-accent text-b-on-accent",
  "MRCC DAKAR": "bg-b-danger/15 text-b-danger ring-1 ring-b-danger",
};

export default function VhfLog({ entries, channel }: { entries: LogEntry[]; channel: number }) {
  const feed = useRef<HTMLOListElement>(null);

  // Keep the newest message in view, like a radio log printer.
  useEffect(() => {
    feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: "smooth" });
  }, [entries.length]);

  return (
    <section className="b-card flex min-h-[420px] flex-col gap-4 xl:row-span-2" aria-label="VHF radio log">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <span className="radar relative inline-block h-2.5 w-2.5 rounded-full bg-b-safe text-b-safe" aria-hidden />
          VHF Radio &amp; Bridge Log
        </h2>
        <span className="b-pill shrink-0 whitespace-nowrap bg-b-accent text-b-on-accent">LISTENING CH {channel}</span>
      </div>
      <ol ref={feed} className="-mr-2 flex max-h-[560px] flex-1 flex-col gap-3 overflow-y-auto pr-2 xl:h-0 xl:max-h-none" data-testid="vhf-log" aria-live="polite">
        {entries.map((e) => (
          <li key={e.id} className="rounded-[10px] border border-b-border bg-b-inner p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <time className="font-tele text-xs font-semibold tabular-nums text-b-muted" dateTime={e.at}>
                {e.at.slice(11, 19)}Z
              </time>
              <span className="b-pill bg-b-card text-b-text ring-1 ring-b-border">CH {String(e.channel).padStart(2, "0")}</span>
              <span className={`b-pill ${SPEAKER_STYLE[e.speaker] ?? "bg-b-card text-b-muted ring-1 ring-b-border"}`}>{e.speaker}</span>
              <span className={`b-pill ${MARKER_STYLE[e.marker]}`}>{e.marker}</span>
              <button className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] text-b-muted hover:text-b-accent"
                aria-label={`Replay message from ${e.speaker}`} onClick={() => speak(e.text)}>
                ▶
              </button>
            </div>
            <p className="mt-1 text-sm leading-relaxed">{e.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
