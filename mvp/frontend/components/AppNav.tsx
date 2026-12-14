"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./Icon";

const NAV: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "Book a flight", icon: "plane", match: (p) => p === "/" || p.startsWith("/search") || p.startsWith("/book") && !p.startsWith("/booking") },
  { href: "/track", label: "My booking", icon: "ticket", match: (p) => p.startsWith("/track") || p.startsWith("/booking") },
  { href: "/desk", label: "Marine desk", icon: "desk", match: (p) => p.startsWith("/desk") },
  { href: "/bridge", label: "Bridge console", icon: "ship", match: (p) => p.startsWith("/bridge") },
];

const TITLES: [string, string][] = [
  ["/search", "Fare results"], ["/booking/", "Booking"], ["/book", "Passenger details"],
  ["/track", "Find a booking"], ["/desk", "Marine desk"],
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" aria-label="Marine Book home" className="flex items-center gap-2.5 rounded-[10px]">
      <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-white/10 text-teal ring-1 ring-white/15">
        <Icon name="anchor" className="h-[18px] w-[18px]" />
      </span>
      {!compact && <span className="font-display text-[17px] font-bold tracking-tight text-white">Marine Book</span>}
    </Link>
  );
}

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-navy px-4 py-6 lg:flex">
      <div className="px-2"><Logo /></div>
      <p className="mt-10 px-3 text-xs font-medium text-white/40">Workspace</p>
      <nav className="mt-2 flex flex-col gap-1" aria-label="Main">
        {NAV.map((item) => {
          const active = item.match(path);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
              className={`group relative flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition duration-200 ease-ocean ${active ? "bg-white/[0.07] text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white"}`}>
              <span className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-teal transition-opacity duration-200 ${active ? "opacity-100" : "opacity-0"}`} />
              <Icon name={item.icon} className={`h-[18px] w-[18px] ${active ? "text-teal" : "text-white/50 group-hover:text-white/80"}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.04] p-4">
        <p className="text-sm font-semibold text-white">Demo environment</p>
        <p className="mt-1 text-xs leading-relaxed text-white/50">Sample fares and simulated payments. No real tickets are issued.</p>
      </div>
    </aside>
  );
}

export function TopBar() {
  const path = usePathname();
  const title = TITLES.find(([prefix]) => path.startsWith(prefix))?.[1] ?? "Book a flight";
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8">
        <div className="rounded-[10px] bg-navy p-1 lg:hidden"><Logo compact /></div>
        <p className="font-display text-[15px] font-semibold text-navy">{title}</p>
        <span className="ml-auto inline-flex items-center gap-2 rounded-full border border-slate-200 bg-arctic px-3 py-1 text-xs font-medium text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-teal" />
          Demo<span className="hidden sm:inline"> · simulated payments</span>
        </span>
        <a href="/Marine_Book_Functional_MVP_8_Slides.pptx" download
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-navy px-4 text-xs font-semibold text-white transition duration-200 ease-ocean hover:bg-maritime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">
          <Icon name="download" className="h-4 w-4" />
          <span className="hidden sm:inline">Download</span> PPT
        </a>
      </div>
    </header>
  );
}

export function MobileTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-white/10 bg-navy pb-[env(safe-area-inset-bottom)] lg:hidden">
      {NAV.map((item) => {
        const active = item.match(path);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-200 ${active ? "text-teal" : "text-white/55"}`}>
            <Icon name={item.icon} className="h-5 w-5" />
            {item.label.replace("Book a flight", "Book").replace("Bridge console", "Bridge").replace("Marine desk", "Desk")}
          </Link>
        );
      })}
    </nav>
  );
}
