import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/AdminNav";
import { PrototypeBanner, Wordmark } from "@/components/ui";
import { getEventBySlug } from "@/lib/store";

export default async function EventAdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ eventSlug: string }> }) {
  const { eventSlug } = await params;
  const event = getEventBySlug(eventSlug);
  if (!event) notFound();
  return (
    <div className="min-h-screen bg-navy-50">
      <PrototypeBanner />
      <header className="border-b border-navy/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/admin" aria-label="All events">
              <Wordmark />
            </Link>
            <span className="text-ink-muted" aria-hidden>
              /
            </span>
            <span className="font-bold text-navy">{event.name}</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold uppercase text-emerald-900">{event.status}</span>
          </div>
          <AdminNav slug={event.slug} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
