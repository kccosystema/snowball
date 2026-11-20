"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ slug }: { slug: string }) {
  const path = usePathname();
  const tabs = [
    ["Dashboard", `/admin/${slug}`],
    ["Advocates", `/admin/${slug}/advocates`],
    ["Templates", `/admin/${slug}/templates`],
    ["Outreach", `/admin/${slug}/outreach`],
  ];
  return (
    <nav aria-label="Event sections" className="mt-4 flex gap-1 overflow-x-auto">
      {tabs.map(([label, href]) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap border-b-4 px-4 py-2.5 text-sm font-bold ${active ? "border-gold text-navy" : "border-transparent text-ink-muted hover:text-navy"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
