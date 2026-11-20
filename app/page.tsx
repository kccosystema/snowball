import Link from "next/link";
import { btn, Wordmark } from "@/components/ui";
import { getAdvocate, getEventBySlug, linksForAdvocate } from "@/lib/store";
import { DEMO_EVENT } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default function Home() {
  const event = getEventBySlug(DEMO_EVENT.slug)!;
  const jordan = getAdvocate(event.id, "jordan-ellis")!;
  const sponsor = getAdvocate(event.id, "northwind-payments")!;
  const li = linksForAdvocate(jordan.id).find((l) => l.channel === "linkedin")!.code;

  const steps: { title: string; body: string; href: string; cta: string; who: string }[] = [
    { who: "Marketing", title: "See the campaign", body: "The dashboard shows 6 weeks of simulated activity: clicks, registrations, a leaderboard, and who hasn't shared yet.", href: `/admin/${event.slug}`, cta: "Open dashboard" },
    { who: "Marketing", title: "Add advocates", body: "Add someone by hand, or import a messy CSV. You map the columns and see errors before anything is saved.", href: `/admin/${event.slug}/advocates`, cta: "Manage advocates" },
    { who: "Speaker", title: "Open Jordan's toolkit", body: "This is what a speaker receives by email: personalized graphics, ready-to-post copy, tracked links, a QR code, and a VIP code.", href: `/t/${jordan.token}`, cta: "Open toolkit" },
    { who: "Their network", title: "Click Jordan's LinkedIn link", body: "The tracked link logs the click (with bot filtering), sets a cookie, and redirects to Jordan's personal landing page.", href: `/r/${li}`, cta: `Click /r/${li}` },
    { who: "Their network", title: "Register", body: "Click Register on the landing page. The simulated HubSpot form carries advocate_ref, and the dashboard credits Jordan.", href: `/r/${li}`, cta: "Try the full loop" },
  ];

  return (
    <div className="min-h-screen bg-navy-50">
      <header className="bg-navy text-white">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6">
          <Wordmark light />
          <p className="mt-10 text-sm font-extrabold uppercase tracking-[0.2em] text-gold">Prototype · simulated data</p>
          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Advocate Hub</h1>
          <p className="mt-4 max-w-2xl text-lg text-navy-100">
            Turn speakers, sponsors, partners, clients, and employees into promoters for {event.name}. Each person gets a personal page, shareable
            graphics, and a tracked link, so we can see who actually drives registrations.
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <h2 className="text-2xl font-bold text-navy">5-minute demo tour</h2>
        <ol className="mt-5 space-y-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy font-heading text-xl font-bold text-gold">{i + 1}</span>
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">{s.who}</p>
                <p className="font-bold text-navy">{s.title}</p>
                <p className="text-sm text-ink-muted">{s.body}</p>
              </div>
              <Link href={s.href} className={btn.navy + " shrink-0 text-sm"}>
                {s.cta} →
              </Link>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-2xl font-bold text-navy">More to poke at</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          <li className="rounded-2xl bg-white p-5 shadow-sm">
            <Link href={`/e/${event.slug}/${sponsor.slug}`} className="font-bold text-navy underline">Sponsor landing page</Link>
            <p className="text-sm text-ink-muted">Same system, different template: logo plus booth number.</p>
          </li>
          <li className="rounded-2xl bg-white p-5 shadow-sm">
            <Link href={`/admin/${event.slug}/templates`} className="font-bold text-navy underline">All share graphics</Link>
            <p className="text-sm text-ink-muted">Every advocate type × LinkedIn, square, and story formats.</p>
          </li>
          <li className="rounded-2xl bg-white p-5 shadow-sm">
            <a href={`/og/${jordan.id}/linkedin`} className="font-bold text-navy underline">The link-preview image</a>
            <p className="text-sm text-ink-muted">What LinkedIn/X show when Jordan's link is pasted (needs a public URL to test for real).</p>
          </li>
          <li className="rounded-2xl bg-white p-5 shadow-sm">
            <Link href={`/admin/${event.slug}/outreach`} className="font-bold text-navy underline">Outreach export</Link>
            <p className="text-sm text-ink-muted">CSV that's ready to import into HubSpot for the toolkit email.</p>
          </li>
        </ul>
      </main>
    </div>
  );
}
