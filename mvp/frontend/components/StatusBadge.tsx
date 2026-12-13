import type { Status } from "@/lib/api";

const STYLES: Record<Status, [string, string]> = {
  PENDING_PAYMENT: ["Awaiting payment", "bg-amber-50 text-amber-800 ring-amber-200 [--dot:var(--color-amber-500)]"],
  PAID: ["Paid, ticketing", "bg-sky-50 text-maritime ring-sky-200 [--dot:var(--color-maritime)]"],
  TICKETED: ["Ticketed", "bg-teal/10 text-[#0f766e] ring-teal/30 [--dot:var(--color-teal)]"],
  CANCELLED: ["Cancelled", "bg-slate-100 text-slate-600 ring-slate-200 [--dot:var(--color-slate-400)]"],
  REFUNDED: ["Refunded", "bg-slate-100 text-slate-600 ring-slate-200 [--dot:var(--color-slate-400)]"],
};

export default function StatusBadge({ status }: { status: Status }) {
  const [label, style] = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--dot)]" />
      {label}
    </span>
  );
}
