import Link from "next/link";
import { PrototypeBanner, Wordmark } from "@/components/ui";
import { listAdvocates, listEvents } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function AdminHome() {
  const events = listEvents();
  return (
    <div className="min-h-screen bg-navy-50">
      <PrototypeBanner />
      <header className="border-b border-navy/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4 sm:px-6">
          <Wordmark />
          <span className="text-sm font-semibold text-ink-muted">Advocate Hub · Admin</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-navy">Events</h1>
          <button disabled className="cursor-not-allowed rounded-full bg-navy/40 px-5 py-2.5 font-bold text-white" title="Not in the prototype">
            + New event
          </button>
        </div>
        <ul className="mt-6 grid gap-4">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/${e.slug}`} className="block rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-navy">{e.name}</h2>
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold uppercase text-emerald-900">{e.status}</span>
                </div>
                <p className="mt-1 text-ink-muted">
                  {e.dateLabel} · {e.location} · {listAdvocates(e.id).length} advocates
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
