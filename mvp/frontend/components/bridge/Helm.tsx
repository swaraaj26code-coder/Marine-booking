"use client";

const ORDERS = ["FULL ASTERN", "HALF ASTERN", "SLOW ASTERN", "DEAD SLOW ASTERN", "STOP", "DEAD SLOW AHEAD", "SLOW AHEAD", "HALF AHEAD", "FULL AHEAD"];
const SHORT = ["F.AST", "H.AST", "S.AST", "D.S.AST", "STOP", "D.S.AHD", "S.AHD", "H.AHD", "F.AHD"];

export function Compass({ heading }: { heading: number }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <section className="b-card flex flex-col items-center gap-3" aria-label="Compass">
      <div className="flex w-full items-baseline justify-between">
        <h2 className="b-label">Heading · HDG</h2>
        <span className="b-label">Gyro · True</span>
      </div>
      <div className="relative aspect-square w-full max-w-[280px]">
        <svg viewBox="-130 -130 260 260" className="absolute inset-0 h-full w-full" aria-hidden>
          <circle r={124} className="fill-b-inner stroke-b-border" strokeWidth={2} />
          <g style={{ transform: `rotate(${-heading}deg)`, transition: "transform 200ms cubic-bezier(.2,.8,.2,1)" }}>
            {ticks.map((d) => (
              <line key={d} x1={0} y1={-118} x2={0} y2={d % 30 === 0 ? -100 : d % 10 === 0 ? -106 : -111}
                transform={`rotate(${d})`} className="stroke-b-muted" strokeWidth={d % 30 === 0 ? 2 : 1} />
            ))}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((d) => (
              <text key={d} transform={`rotate(${d}) translate(0 -84)`} textAnchor="middle" dominantBaseline="middle"
                className={d === 0 ? "fill-b-danger" : "fill-b-text"} fontSize={d % 90 === 0 ? 16 : 11} fontWeight={700}>
                {({ 0: "N", 90: "E", 180: "S", 270: "W" } as Record<number, string>)[d] ?? String(d).padStart(3, "0")}
              </text>
            ))}
          </g>
          <path d="M0 -127 L-7 -113 L7 -113 Z" className="fill-b-accent" />
          <line x1={0} y1={-60} x2={0} y2={-30} className="stroke-b-accent" strokeWidth={3} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="b-num" data-testid="heading">{heading.toFixed(1).padStart(5, "0")}°</span>
          <span className="b-label mt-1">HDG</span>
        </div>
      </div>
    </section>
  );
}

export function Readout({ label, value, unit, note, tone = "text-b-text", testId }: {
  label: string; value: string; unit: string; note?: string; tone?: string; testId?: string;
}) {
  return (
    <section className="b-card space-y-2">
      <h2 className="b-label">{label}</h2>
      <p className={`b-num ${tone}`} data-testid={testId}>
        {value}<span className="ml-1 text-sm font-semibold text-b-muted">{unit}</span>
      </p>
      {note && <p className="b-label">{note}</p>}
    </section>
  );
}

export function Rudder({ angle }: { angle: number }) {
  const point = (deg: number, r: number) => {
    const rad = (deg * Math.PI) / 180;
    return [100 + r * Math.sin(rad), 118 - r * Math.cos(rad)]; // pivot at (100, 118)
  };
  const arc = (from: number, to: number) => {
    const [x1, y1] = point(from, 80);
    const [x2, y2] = point(to, 80);
    return `M${x1} ${y1} A80 80 0 0 1 ${x2} ${y2}`;
  };
  const [nx, ny] = point(angle, 70);
  const side = Math.abs(angle) < 0.5 ? "MIDSHIPS" : angle < 0 ? "PORT" : "STBD";
  return (
    <section className="b-card" aria-label="Rudder angle">
      <div className="flex items-baseline justify-between">
        <h2 className="b-label">Rudder angle</h2>
        <span className="font-tele text-sm font-bold tabular-nums" data-testid="rudder">
          {side} {Math.abs(angle).toFixed(1)}°
        </span>
      </div>
      <svg viewBox="0 0 200 132" className="mx-auto mt-2 w-full max-w-[320px]" aria-hidden>
        <path d={arc(-35, 0)} fill="none" stroke="var(--b-port)" strokeWidth={10} strokeLinecap="round" opacity={0.85} />
        <path d={arc(0, 35)} fill="none" stroke="var(--b-stbd)" strokeWidth={10} strokeLinecap="round" opacity={0.85} />
        {[-35, -30, -20, -10, 0, 10, 20, 30, 35].map((d) => {
          const [x1, y1] = point(d, 90);
          const [x2, y2] = point(d, 98);
          const [tx, ty] = point(d, 108);
          return (
            <g key={d}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-b-muted" strokeWidth={1.5} />
              {d % 10 === 0 && <text x={tx} y={ty + 3} textAnchor="middle" fontSize={8} className="fill-b-muted">{Math.abs(d)}</text>}
            </g>
          );
        })}
        <line x1={100} y1={118} x2={nx} y2={ny} className="stroke-b-text" strokeWidth={3} strokeLinecap="round"
          style={{ transition: "all 200ms cubic-bezier(.2,.8,.2,1)" }} />
        <circle cx={100} cy={118} r={6} className="fill-b-text" />
        <text x={30} y={128} fontSize={9} fontWeight={700} fill="var(--b-port)">PORT</text>
        <text x={170} y={128} fontSize={9} fontWeight={700} fill="var(--b-stbd)" textAnchor="end">STBD</text>
      </svg>
    </section>
  );
}

export function Telegraph({ value, onChange, busy }: { value: number; onChange: (v: number) => void; busy: boolean }) {
  const tone = value > 0 ? "text-b-safe" : value < 0 ? "text-b-caution" : "text-b-text";
  return (
    <section className="b-card space-y-4" aria-label="Engine telegraph">
      <div className="flex items-baseline justify-between">
        <h2 className="b-label">Engine telegraph</h2>
        <span className={`font-tele text-sm font-bold ${tone}`} data-testid="telegraph-order">{ORDERS[value + 4]}</span>
      </div>
      <input
        type="range" min={-4} max={4} step={1} value={value} disabled={busy}
        aria-label="Engine order" aria-valuetext={ORDERS[value + 4]}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full cursor-pointer accent-[var(--b-accent)]"
      />
      <div className="grid grid-cols-9 text-center font-tele text-[10px] font-bold leading-tight text-b-muted">
        {SHORT.map((s, i) => (
          <button key={s} type="button" onClick={() => onChange(i - 4)} disabled={busy}
            className={`min-h-11 rounded-md px-0.5 ${i - 4 === value ? "bg-b-accent text-b-on-accent" : "hover:text-b-text"}`}>
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
