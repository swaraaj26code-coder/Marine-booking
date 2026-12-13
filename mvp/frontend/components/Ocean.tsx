/** A smooth sine-like line: one curve, then T commands mirror it into alternating crests and troughs. */
const wave = (y: number, amp: number, step: number, count: number) =>
  `M0 ${y} Q ${step / 2} ${y - amp} ${step} ${y} ` + Array.from({ length: count }, (_, k) => `T ${(k + 2) * step} ${y}`).join(" ");

/** Quiet ocean horizon: one deep gradient, a faint horizon glow, and fine wave lines that drift slowly.
 *  shortcut: drawn in SVG because the app ships no photography; swap in a licensed photo when one exists. */
export function OceanBackdrop({ className = "" }: { className?: string }) {
  const lines = [62, 70, 78, 86, 94];
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#0b1f33_0%,#0f2a44_55%,#146c94_130%)]" />
      <div className="absolute inset-x-0 top-[58%] h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      <div className="absolute left-1/2 top-[58%] h-40 w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-[100%] bg-teal/15 blur-3xl" />
      <svg viewBox="0 0 1200 100" preserveAspectRatio="none" className="absolute inset-x-[-40px] bottom-0 h-[42%] w-[calc(100%+80px)] motion-safe:animate-drift">
        {lines.map((y, i) => (
          <path key={y} fill="none" stroke="white" strokeOpacity={0.05 + i * 0.025} strokeWidth={1}
            d={wave(y, 3 + i, 100, 13)} />
        ))}
      </svg>
    </div>
  );
}

/** Very light wave texture for neutral surfaces. */
export function WaveTexture({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" className={`pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full text-maritime ${className}`} aria-hidden>
      {[30, 40, 50].map((y, i) => (
        <path key={y} fill="none" stroke="currentColor" strokeOpacity={0.06 + i * 0.03}
          d={wave(y, 6, 50, 9)} />
      ))}
    </svg>
  );
}
