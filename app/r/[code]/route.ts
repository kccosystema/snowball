import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { detectBot } from "@/lib/bots";
import { getAdvocateById, getEventById, getLink, hashIp, recordClick } from "@/lib/store";

export const dynamic = "force-dynamic";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const link = getLink(code);
  const adv = link ? getAdvocateById(link.advocateId) : null;
  const event = adv ? getEventById(adv.eventId) : null;
  if (!link || !adv || !event) return NextResponse.redirect(new URL("/", req.url));

  const ua = req.headers.get("user-agent");
  const botReason = detectBot(ua, req.headers);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
  const visitorId = req.cookies.get("adv_vid")?.value ?? randomUUID();

  if (req.method === "GET") {
    recordClick({
      code,
      advocateId: adv.id,
      eventId: event.id,
      channel: link.channel,
      occurredAt: new Date().toISOString(),
      referrer: req.headers.get("referer"),
      userAgent: ua ?? "",
      ipHash: hashIp(ip),
      visitorId,
      isBot: !!botReason,
      botReason: botReason ?? undefined,
      simulated: false,
    });
  }

  const dest = new URL(`/e/${event.slug}/${adv.slug}`, req.url);
  dest.searchParams.set("utm_source", link.channel);
  dest.searchParams.set("utm_medium", "advocate");
  dest.searchParams.set("utm_campaign", event.slug);
  dest.searchParams.set("utm_content", adv.slug);
  dest.searchParams.set("ref", code);

  const res = NextResponse.redirect(dest, 302);
  if (!botReason) {
    const opts = { httpOnly: true, sameSite: "lax" as const, secure: req.nextUrl.protocol === "https:", maxAge: COOKIE_MAX_AGE, path: "/" };
    res.cookies.set("adv_ref", code, opts);
    res.cookies.set("adv_vid", visitorId, { ...opts, maxAge: 60 * 60 * 24 * 365 });
  }
  res.headers.set("Cache-Control", "no-store");
  return res;
}
