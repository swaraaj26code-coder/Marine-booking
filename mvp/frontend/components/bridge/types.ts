export type BridgeState = {
  vessel: { name: string; callsign: string; imo: string; flag: string };
  utc: string;
  lat: number;
  lon: number;
  heading: number;
  course: number;
  sog: number;
  making_way: "AHEAD" | "ASTERN" | "STOPPED";
  depth: number;
  rudder: number;
  telegraph: number;
  telegraph_order: string;
  channel: number;
  channels: number[];
};

export type Marker = "MAYDAY" | "PAN-PAN" | "SECURITE" | "INFORMATION" | "WARNING" | "INSTRUCTION";

export type Phrase = { id: string; category: string; marker: Marker; text: string };

export type LogEntry = { id: number; at: string; speaker: string; channel: number; marker: Marker; text: string };

export const MARKERS: Marker[] = ["MAYDAY", "PAN-PAN", "SECURITE", "INFORMATION", "WARNING", "INSTRUCTION"];

/** Colour per message marker: distress red, urgency/caution amber, routine neutral/blue. */
export const MARKER_STYLE: Record<Marker, string> = {
  MAYDAY: "bg-b-danger text-white",
  "PAN-PAN": "bg-b-caution text-black",
  SECURITE: "bg-b-caution/20 text-b-caution ring-1 ring-b-caution",
  WARNING: "bg-b-caution/15 text-b-caution",
  INFORMATION: "bg-b-inner text-b-muted ring-1 ring-b-border",
  INSTRUCTION: "bg-b-accent/15 text-b-accent",
};

/** 14.62345 → 14° 37.407' N */
export function dm(value: number, pos: string, neg: string, degDigits: number) {
  const abs = Math.abs(value);
  const deg = Math.floor(abs);
  const min = ((abs - deg) * 60).toFixed(3).padStart(6, "0");
  return `${String(deg).padStart(degDigits, "0")}° ${min}' ${value >= 0 ? pos : neg}`;
}
