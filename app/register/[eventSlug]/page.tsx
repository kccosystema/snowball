import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { btn, PrototypeBanner, Wordmark } from "@/components/ui";
import { CHANNEL_LABELS } from "@/lib/stats";
import { getAdvocateById, getEventBySlug, getLink } from "@/lib/store";
import { submitRegistration } from "./actions";

export const metadata: Metadata = { title: "Register (simulated)", robots: { index: false } };

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventSlug: string }>;
  searchParams: Promise<{ ref?: string; done?: string; error?: string }>;
}) {
  const { eventSlug } = await params;
  const sp = await searchParams;
  const event = getEventBySlug(eventSlug);
  if (!event) notFound();
  const ref = sp.ref || (await cookies()).get("adv_ref")?.value || "";
  const link = ref ? getLink(ref) : null;
  const adv = link ? getAdvocateById(link.advocateId) : null;

  const field = "mt-1 w-full rounded-lg border border-navy/20 px-3 py-2.5 focus:border-navy focus:outline-none";

  return (
    <div className="min-h-screen bg-navy-50">
      <PrototypeBanner />
      <header className="bg-navy">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
          <Wordmark light />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <p className="text-sm font-bold uppercase tracking-widest text-gold-dark">Registration</p>
        <h1 className="mt-1 text-3xl font-bold text-navy">{event.name}</h1>
        <p className="mt-1 text-ink-muted">
          {event.dateLabel} · {event.location}
        </p>

        {sp.done ? (
          <div className="mt-8 rounded-2xl bg-white p-8 shadow-sm" role="status">
            <h2 className="text-2xl font-bold text-navy">You're registered! 🎉</h2>
            <p className="mt-2 text-ink-muted">
              {adv
                ? `This registration was credited to ${adv.firstName} ${adv.lastName} (${CHANNEL_LABELS[link!.channel]}).`
                : "This registration came in without an advocate code (organic)."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/admin/${event.slug}`} className={btn.navy}>
                See it on the dashboard →
              </Link>
              {adv && (
                <Link href={`/t/${adv.token}`} className={btn.ghost}>
                  {adv.firstName}'s toolkit
                </Link>
              )}
            </div>
          </div>
        ) : (
          <form action={submitRegistration} className="mt-8 space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <p className="rounded-lg border border-dashed border-gold bg-gold-light/30 p-3 text-sm text-ink">
              <strong>Simulated HubSpot form.</strong> In production this is your real HubSpot registration form. The
              hidden <code className="font-mono">advocate_ref</code> field is filled from the <code>?ref=</code> in the URL.
              Current value:{" "}
              <code className="font-mono font-bold">{ref || "(none)"}</code>
              {adv && (
                <>
                  {" "}
                  → {adv.firstName} {adv.lastName} via {CHANNEL_LABELS[link!.channel]}
                </>
              )}
            </p>
            {sp.error && (
              <p role="alert" className="font-semibold text-red-700">
                Please enter at least a first name and email.
              </p>
            )}
            <input type="hidden" name="eventSlug" value={event.slug} />
            <input type="hidden" name="advocate_ref" value={ref} />
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-bold text-navy">
                First name
                <input name="firstname" required autoComplete="given-name" className={field} />
              </label>
              <label className="block text-sm font-bold text-navy">
                Last name
                <input name="lastname" autoComplete="family-name" className={field} />
              </label>
            </div>
            <label className="block text-sm font-bold text-navy">
              Work email
              <input name="email" type="email" required autoComplete="email" className={field} />
            </label>
            <label className="block text-sm font-bold text-navy">
              Financial institution
              <input name="company" autoComplete="organization" className={field} />
            </label>
            <button type="submit" className={btn.gold}>
              Complete registration
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
