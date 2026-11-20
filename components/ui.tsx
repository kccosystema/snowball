import Link from "next/link";
import type { AdvocateType } from "@/lib/types";

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-[0.18em] ${light ? "text-white" : "text-navy"}`}>
      <span aria-hidden className="inline-block h-4 w-4 rounded-full bg-gold" />
      ALKAMI
    </span>
  );
}

const TYPE_STYLES: Record<AdvocateType, string> = {
  speaker: "bg-navy text-white",
  sponsor: "bg-gold-light text-navy",
  partner: "bg-navy-100 text-navy",
  attendee: "bg-emerald-100 text-emerald-900",
  employee: "bg-slate-200 text-slate-800",
};

export function TypeBadge({ type }: { type: AdvocateType }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${TYPE_STYLES[type]}`}>{type}</span>
  );
}

export function Initials({ first, last, size = "md", light = false }: { first: string; last: string; size?: "sm" | "md" | "lg"; light?: boolean }) {
  const s = size === "lg" ? "h-28 w-28 text-4xl ring-4" : size === "md" ? "h-14 w-14 text-xl ring-2" : "h-9 w-9 text-sm ring-2";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-heading font-bold ring-gold ${s} ${light ? "bg-navy-800 text-white" : "bg-navy text-white"}`}
    >
      {first[0]}
      {last[0]}
    </span>
  );
}

export function PrototypeBanner() {
  return (
    <div className="bg-gold-light px-4 py-1.5 text-center text-xs font-semibold text-navy">
      Prototype with simulated data. Nothing here is connected to HubSpot or any Alkami system.{" "}
      <Link href="/" className="underline">
        Demo tour
      </Link>
    </div>
  );
}

export const btn = {
  gold: "inline-flex items-center justify-center gap-2 rounded-full bg-gold px-6 py-3 font-extrabold text-navy shadow-sm transition hover:bg-gold-light",
  navy: "inline-flex items-center justify-center gap-2 rounded-full bg-navy px-5 py-2.5 font-bold text-white transition hover:bg-navy-800",
  ghost: "inline-flex items-center justify-center gap-2 rounded-full border border-navy/20 bg-white px-4 py-2 text-sm font-bold text-navy transition hover:border-navy hover:bg-navy-50",
};
