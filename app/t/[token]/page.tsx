import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { CopyButton } from "@/components/CopyButton";
import { PostCard } from "@/components/PostCard";
import { btn, PrototypeBanner, Wordmark } from "@/components/ui";
import { advocateStats, CHANNEL_LABELS } from "@/lib/stats";
import { getAdvocateByToken, getEventById, linksForAdvocate } from "@/lib/store";
import { fill, mergeContext, TEMPLATES } from "@/lib/templates";
import { IMAGE_FORMATS, type ImageFormat } from "@/lib/types";
import { getOrigin } from "@/lib/url";

export const metadata: Metadata = { title: "Your promo toolkit", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Toolkit({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const adv = getAdvocateByToken(token);
  const event = adv ? getEventById(adv.eventId) : null;
  if (!adv || !event) notFound();

  const origin = await getOrigin();
  const links = Object.fromEntries(linksForAdvocate(adv.id).map((l) => [l.channel, `${origin}/r/${l.code}`])) as Record<
    "linkedin" | "x" | "email" | "copy" | "qr",
    string
  >;
  const t = TEMPLATES[adv.type];
  const ctx = (link: string) => mergeContext(event, adv, link);
  const stats = advocateStats(event.id, adv);
  const qrSvg = await QRCode.toString(links.qr, { type: "svg", margin: 1, color: { dark: "#071351", light: "#ffffff" } });
  const qrPng = await QRCode.toDataURL(links.qr, { margin: 2, width: 800, color: { dark: "#071351", light: "#ffffff" } });

  return (
    <div className="min-h-screen bg-navy-50">
      <PrototypeBanner />
      <header className="bg-navy text-white">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-6">
          <Wordmark light />
          <p className="mt-8 text-sm font-extrabold uppercase tracking-[0.2em] text-gold">Your promo toolkit</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Hi {adv.firstName}, thanks for helping spread the word about {event.name}!
          </h1>
          <p className="mt-3 max-w-2xl text-navy-100">
            Everything below is personalized for you. Share it anywhere — every link is tracked so we can thank our top
            advocates. It takes about two minutes.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-gold-light px-2.5 py-0.5 text-xs font-bold capitalize text-navy">{adv.type}</span>
            <Link href={`/e/${event.slug}/${adv.slug}`} className="font-bold text-gold-light underline underline-offset-4">
              Preview your personal page ↗
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
        <section aria-labelledby="impact" className="grid grid-cols-3 gap-3 rounded-2xl bg-white p-5 shadow-sm sm:gap-6 sm:p-6">
          <h2 id="impact" className="sr-only">
            Your impact so far
          </h2>
          {[
            ["Link clicks", stats.clicks],
            ["People reached", stats.visitors],
            ["Registrations", stats.registrations],
          ].map(([label, v]) => (
            <div key={label as string}>
              <p className="font-heading text-3xl font-bold text-navy sm:text-4xl">{v}</p>
              <p className="text-sm text-ink-muted">{label}</p>
            </div>
          ))}
        </section>

        <section aria-labelledby="step1">
          <h2 id="step1" className="text-2xl font-bold text-navy">
            <span className="text-gold-dark">1.</span> Download your graphics
          </h2>
          <p className="mt-1 text-ink-muted">
            Tip: on LinkedIn, just paste your link. The preview automatically shows your personalized graphic.
          </p>
          <div className="mt-5 grid gap-5 md:grid-cols-[2fr_1fr_0.62fr]">
            {(Object.keys(IMAGE_FORMATS) as ImageFormat[]).map((f) => (
              <figure key={f} className="flex flex-col rounded-2xl bg-white p-3 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/og/${adv.id}/${f}`}
                  alt={`Your ${IMAGE_FORMATS[f].label} graphic`}
                  width={IMAGE_FORMATS[f].width}
                  height={IMAGE_FORMATS[f].height}
                  className="h-auto w-full rounded-lg"
                />
                <figcaption className="mt-3 flex flex-1 flex-col justify-end gap-2">
                  <span className="text-sm font-bold text-navy">
                    {IMAGE_FORMATS[f].label} <span className="font-normal text-ink-muted">· {IMAGE_FORMATS[f].hint}</span>
                  </span>
                  <a href={`/og/${adv.id}/${f}?download=1`} download className={btn.ghost}>
                    Download PNG
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section aria-labelledby="step2">
          <h2 id="step2" className="text-2xl font-bold text-navy">
            <span className="text-gold-dark">2.</span> Share a post
          </h2>
          <p className="mt-1 text-ink-muted">We drafted these for you. Edit them however you like before posting.</p>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <PostCard id="post-li" kind="linkedin" title="LinkedIn post" initial={fill(t.posts.linkedin, ctx(links.linkedin))} shareUrl={links.linkedin} />
            <div className="space-y-5">
              <PostCard id="post-x" kind="x" title="X post" initial={fill(t.posts.x, ctx(links.x))} shareUrl={links.x} />
              <PostCard
                id="post-email"
                kind="email"
                title="Email to your network"
                subject={fill(t.posts.emailSubject, ctx(links.email))}
                initial={fill(t.posts.emailBody, ctx(links.email))}
                shareUrl={links.email}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="step3">
          <h2 id="step3" className="text-2xl font-bold text-navy">
            <span className="text-gold-dark">3.</span> Your personal links
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto]">
            <ul className="divide-y divide-navy/10 rounded-2xl bg-white shadow-sm">
              {(["copy", "linkedin", "x", "email"] as const).map((c) => (
                <li key={c} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-navy">{c === "copy" ? "General link (newsletters, signatures, Slack…)" : `For ${CHANNEL_LABELS[c]}`}</p>
                    <p className="truncate font-mono text-sm text-ink-muted">{links[c]}</p>
                  </div>
                  <CopyButton text={links[c]} label="Copy link" />
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-sm font-bold text-navy">QR code for slides & print</p>
              <div className="mt-2 w-40" role="img" aria-label="QR code linking to your page" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <a href={qrPng} download={`${adv.slug}-qr.png`} className={btn.ghost + " mt-3"}>
                Download QR
              </a>
            </div>
          </div>
        </section>

        {adv.incentiveCode && (
          <section aria-labelledby="perk" className="rounded-2xl bg-navy p-6 text-white sm:p-8">
            <h2 id="perk" className="text-2xl font-bold">
              A perk for your network 🎁
            </h2>
            <p className="mt-2 text-navy-100">Share this code. Anyone who registers with it gets VIP access to the opening reception.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-xl border-2 border-dashed border-gold px-5 py-2 font-mono text-2xl font-bold tracking-widest text-gold-light">
                {adv.incentiveCode}
              </span>
              <CopyButton text={adv.incentiveCode} label="Copy code" className={btn.gold + " !py-2"} />
            </div>
          </section>
        )}

        <p className="text-center text-sm text-ink-muted">
          Questions? Reply to the email this link came in. · This page is private to you, so please don't share the URL
          itself.
        </p>
      </main>
    </div>
  );
}
