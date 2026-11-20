import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { btn, Initials, Wordmark } from "@/components/ui";
import { getAdvocate, getEventBySlug, getLink, linksForAdvocate } from "@/lib/store";
import { fill, mergeContext, TEMPLATES } from "@/lib/templates";
import { getOrigin } from "@/lib/url";

type Params = { eventSlug: string; advocateSlug: string };

function load(p: Params) {
  const event = getEventBySlug(p.eventSlug);
  const adv = event ? getAdvocate(event.id, p.advocateSlug) : null;
  if (!event || !adv || event.status === "draft") return null;
  return { event, adv };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = load(await params);
  if (!data) return {};
  const { event, adv } = data;
  const origin = await getOrigin();
  const t = TEMPLATES[adv.type];
  const ctx = mergeContext(event, adv);
  const who = adv.type === "sponsor" ? adv.company : `${adv.firstName} ${adv.lastName}`;
  const title = `${fill(t.landingHeadline, ctx).replace(/^Join me/, `Join ${who}`).replace(/^I'll be/, `${who} will be`).replace(/^See you/, `${who}: See you`)}`;
  const description = fill(t.landingSubhead, ctx);
  const image = `${origin}/og/${adv.id}/linkedin`;
  const url = `${origin}/e/${event.slug}/${adv.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      siteName: event.name,
      images: [{ url: image, width: 1200, height: 627, alt: `${who} at ${event.name}` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function AdvocateLanding({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const data = load(await params);
  if (!data) notFound();
  const { event, adv } = data;
  const sp = await searchParams;
  const jar = await cookies();

  // Which tracked code should registration be credited to?
  const own = linksForAdvocate(adv.id);
  const candidate = sp.ref ?? jar.get("adv_ref")?.value;
  const ref = candidate && getLink(candidate)?.advocateId === adv.id ? candidate : own.find((l) => l.channel === "copy")!.code;
  const registerHref = `/register/${event.slug}?ref=${encodeURIComponent(ref)}`;

  const t = TEMPLATES[adv.type];
  const ctx = mergeContext(event, adv);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-navy">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Wordmark light />
          <Link href={registerHref} className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-bold text-white hover:bg-white/10">
            Register
          </Link>
        </div>
      </header>

      <main id="main" className="flex-1">
        <section className="relative overflow-hidden bg-navy text-white">
          <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-navy-800 opacity-80" />
          <div className="relative mx-auto grid max-w-5xl gap-10 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-[auto_1fr] md:items-center md:pb-24 md:pt-16">
            <div className="flex justify-center md:justify-start">
              {adv.type === "sponsor" ? (
                <div className="flex h-36 w-52 items-center justify-center rounded-2xl border-4 border-gold bg-white p-4 text-center font-heading text-2xl font-bold text-navy">
                  {adv.company}
                </div>
              ) : (
                <Initials first={adv.firstName} last={adv.lastName} size="lg" light />
              )}
            </div>
            <div className="text-center md:text-left">
              <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-gold">{t.eyebrow} {event.shortName}</p>
              <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">{fill(t.landingHeadline, ctx)}</h1>
              <p className="mt-4 max-w-2xl text-lg text-navy-100">{fill(t.landingSubhead, ctx)}</p>
              {adv.type !== "sponsor" && (
                <p className="mt-6 text-base">
                  <span className="font-extrabold">
                    {adv.firstName} {adv.lastName}
                  </span>
                  <span className="text-navy-100">
                    {" "}
                    · {adv.title}, {adv.company}
                  </span>
                </p>
              )}
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:items-start">
                <Link href={registerHref} className={btn.gold + " text-lg"}>
                  {t.ctaLabel} →
                </Link>
                <p className="text-sm text-navy-100">
                  {event.dateLabel} · {event.location}
                </p>
              </div>
            </div>
          </div>
        </section>

        {(adv.details.sessionTitle || adv.details.boothNumber) && (
          <section className="mx-auto -mt-8 max-w-5xl px-4 sm:px-6">
            <div className="relative rounded-2xl border border-navy/10 bg-white p-6 shadow-lg sm:p-8">
              {adv.details.sessionTitle ? (
                <>
                  <h2 className="text-sm font-extrabold uppercase tracking-widest text-gold-dark">Session</h2>
                  <p className="mt-2 font-heading text-2xl font-bold text-navy">{adv.details.sessionTitle}</p>
                  <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-ink-muted">
                    {adv.details.sessionTime && (
                      <div>
                        <dt className="sr-only">When</dt>
                        <dd>🗓 {adv.details.sessionTime}</dd>
                      </div>
                    )}
                    {adv.details.room && (
                      <div>
                        <dt className="sr-only">Where</dt>
                        <dd>📍 {adv.details.room}</dd>
                      </div>
                    )}
                  </dl>
                </>
              ) : (
                <>
                  <h2 className="text-sm font-extrabold uppercase tracking-widest text-gold-dark">Find us onsite</h2>
                  <p className="mt-2 font-heading text-2xl font-bold text-navy">Booth {adv.details.boothNumber}</p>
                  <p className="mt-2 text-ink-muted">
                    {adv.details.sponsorTier} Sponsor · Ask for {adv.firstName} {adv.lastName}, {adv.title}
                  </p>
                </>
              )}
            </div>
          </section>
        )}

        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold text-navy">About {event.name}</h2>
          <p className="mt-3 max-w-3xl text-lg text-ink-muted">{event.description}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {event.highlights.map((h) => (
              <li key={h} className="rounded-2xl bg-navy-50 p-5">
                <span aria-hidden className="mb-3 block h-1.5 w-10 rounded bg-gold" />
                <span className="font-semibold text-ink">{h}</span>
              </li>
            ))}
          </ul>
          <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl bg-navy p-8 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-heading text-2xl font-bold">{event.dateLabel}</p>
              <p className="text-navy-100">
                {event.venue}, {event.location}
              </p>
            </div>
            <Link href={registerHref} className={btn.gold}>
              {t.ctaLabel} →
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-navy/10 py-6 text-center text-sm text-ink-muted">
        Invited by {adv.firstName} {adv.lastName} · © Alkami Technology
      </footer>
    </div>
  );
}
