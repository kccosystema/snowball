import { createHash, randomUUID } from "node:crypto";
import { DEMO_ADVOCATES, DEMO_EVENT, SIM_ACTIVITY } from "./seed";
import {
  CHANNELS,
  type Advocate,
  type Channel,
  type Click,
  type Conversion,
  type EventRecord,
  type TrackedLink,
} from "./types";

/**
 * PROTOTYPE STORE — everything lives in server memory and resets on restart.
 * In the real build this file is replaced by Supabase queries; the function
 * signatures are deliberately shaped like that data-access layer.
 */

interface DB {
  events: EventRecord[];
  advocates: Advocate[];
  links: TrackedLink[];
  clicks: Click[];
  conversions: Conversion[];
}

const g = globalThis as unknown as { __advocateDb?: DB };

// ---------- helpers ----------

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function shortCode(seed: string, len = 7) {
  const bytes = createHash("sha256").update(seed).digest();
  let out = "";
  for (let i = 0; i < len; i++) out += B58[bytes[i] % B58.length];
  return out;
}

export function hashIp(ip: string) {
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${ip}|${day}|${process.env.IP_SALT ?? "prototype-salt"}`).digest("hex").slice(0, 16);
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function linksFor(advocateId: string): TrackedLink[] {
  return CHANNELS.map((channel) => ({ code: shortCode(`${advocateId}:${channel}`), advocateId, channel }));
}

const CHANNEL_WEIGHTS: [Channel, number][] = [
  ["linkedin", 0.55],
  ["email", 0.2],
  ["x", 0.1],
  ["copy", 0.1],
  ["qr", 0.05],
];
const BOT_UAS = [
  "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
  "Twitterbot/1.0",
  "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
];
const FIRST = ["Alex", "Morgan", "Jamie", "Riley", "Casey", "Drew", "Jesse", "Kendall", "Quinn", "Reese", "Rowan", "Skyler", "Blake", "Cameron", "Harper", "Logan", "Parker", "Sydney"];
const LAST = ["Garcia", "Johnson", "Lee", "Martin", "Clark", "Lewis", "Walker", "Young", "Allen", "King", "Wright", "Hill", "Green", "Adams", "Baker", "Nelson"];
const BANKS = ["firstcoastbank", "mesacu", "heartlandfcu", "bluewaterbank", "pinecrestcu", "unionvalley", "redrockbank", "lakeviewcu"];

function pick<T>(rand: () => number, weighted: [T, number][]): T {
  let r = rand();
  for (const [v, w] of weighted) {
    if ((r -= w) <= 0) return v;
  }
  return weighted[0][0];
}

/** Generates ~6 weeks of believable history so the dashboard isn't empty on first load. */
function simulateHistory(db: DB) {
  const rand = mulberry32(20270413);
  const now = Date.now();
  const DAYS = 42;
  for (const adv of db.advocates) {
    const activity = SIM_ACTIVITY[adv.slug] ?? 0;
    if (activity === 0) continue;
    const advLinks = db.links.filter((l) => l.advocateId === adv.id);
    const visitors: string[] = [];
    for (let d = DAYS; d >= 0; d--) {
      // Bursty: advocates post a few times; clicks spike then decay.
      const sinceInvite = DAYS - d;
      const burst = Math.exp(-((sinceInvite % 12) / 3)) * 6 + 1;
      const expected = activity * burst * (0.6 + rand() * 0.8);
      const n = Math.round(expected);
      for (let k = 0; k < n; k++) {
        const channel = pick(rand, CHANNEL_WEIGHTS);
        const link = advLinks.find((l) => l.channel === channel)!;
        const ts = new Date(now - d * 86400000 - Math.floor(rand() * 86400000));
        if (ts.getTime() > now) continue;
        const isBot = rand() < 0.12;
        const repeat = !isBot && visitors.length > 0 && rand() < 0.22;
        const visitorId = isBot ? `bot-${Math.floor(rand() * 1e9)}` : repeat ? visitors[Math.floor(rand() * visitors.length)] : randomUUIDFrom(rand);
        if (!isBot && !repeat) visitors.push(visitorId);
        db.clicks.push({
          id: randomUUIDFrom(rand),
          code: link.code,
          advocateId: adv.id,
          eventId: adv.eventId,
          channel,
          occurredAt: ts.toISOString(),
          referrer: channel === "linkedin" ? "https://www.linkedin.com/" : channel === "x" ? "https://t.co/" : null,
          userAgent: isBot ? BOT_UAS[Math.floor(rand() * BOT_UAS.length)] : "Mozilla/5.0 (simulated)",
          ipHash: visitorId.slice(0, 16),
          visitorId,
          isBot,
          botReason: isBot ? "user-agent" : undefined,
          simulated: true,
        });
        if (!isBot && !repeat && rand() < 0.11) {
          const fn = FIRST[Math.floor(rand() * FIRST.length)];
          const ln = LAST[Math.floor(rand() * LAST.length)];
          db.conversions.push({
            id: randomUUIDFrom(rand),
            eventId: adv.eventId,
            advocateId: adv.id,
            refCode: link.code,
            channel,
            name: `${fn} ${ln}`,
            email: `${fn}.${ln}@${BANKS[Math.floor(rand() * BANKS.length)]}.example`.toLowerCase(),
            occurredAt: new Date(Math.min(now, ts.getTime() + rand() * 3 * 3600000)).toISOString(),
            source: "simulated_hubspot_form",
            simulated: true,
          });
        }
      }
    }
  }
  // A few registrations that came in with no advocate attached (baseline / organic).
  for (let i = 0; i < 18; i++) {
    const fn = FIRST[Math.floor(rand() * FIRST.length)];
    const ln = LAST[Math.floor(rand() * LAST.length)];
    db.conversions.push({
      id: randomUUIDFrom(rand),
      eventId: DEMO_EVENT.id,
      advocateId: null,
      refCode: null,
      channel: null,
      name: `${fn} ${ln}`,
      email: `${fn}.${ln}@${BANKS[Math.floor(rand() * BANKS.length)]}.example`.toLowerCase(),
      occurredAt: new Date(now - rand() * DAYS * 86400000).toISOString(),
      source: "simulated_hubspot_form",
      simulated: true,
    });
  }
}

function randomUUIDFrom(rand: () => number) {
  const h = Array.from({ length: 32 }, () => Math.floor(rand() * 16).toString(16)).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function init(): DB {
  const db: DB = {
    events: [DEMO_EVENT],
    advocates: DEMO_ADVOCATES.map((a) => ({ ...a, details: { ...a.details } })),
    links: [],
    clicks: [],
    conversions: [],
  };
  db.links = db.advocates.flatMap((a) => linksFor(a.id));
  simulateHistory(db);
  return db;
}

function db(): DB {
  if (!g.__advocateDb) g.__advocateDb = init();
  return g.__advocateDb;
}

export function resetDemo() {
  g.__advocateDb = init();
}

// ---------- events ----------

export function listEvents() {
  return db().events;
}
export function getEventBySlug(slug: string) {
  return db().events.find((e) => e.slug === slug) ?? null;
}
export function getEventById(id: string) {
  return db().events.find((e) => e.id === id) ?? null;
}

// ---------- advocates ----------

export function listAdvocates(eventId: string) {
  return db().advocates.filter((a) => a.eventId === eventId);
}
export function getAdvocate(eventId: string, slug: string) {
  return db().advocates.find((a) => a.eventId === eventId && a.slug === slug) ?? null;
}
export function getAdvocateById(id: string) {
  return db().advocates.find((a) => a.id === id) ?? null;
}
export function getAdvocateByToken(token: string) {
  return db().advocates.find((a) => a.token === token) ?? null;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

export type NewAdvocate = Omit<Advocate, "id" | "slug" | "token" | "createdAt" | "eventId">;

/** Insert, or update when the email already exists for this event. Returns "inserted" | "updated". */
export function upsertAdvocate(eventId: string, input: NewAdvocate): "inserted" | "updated" {
  const d = db();
  const existing = d.advocates.find((a) => a.eventId === eventId && a.email.toLowerCase() === input.email.toLowerCase());
  if (existing) {
    Object.assign(existing, { ...input, details: { ...existing.details, ...input.details } });
    return "updated";
  }
  const base = slugify(input.type === "sponsor" ? input.company : `${input.firstName} ${input.lastName}`) || "advocate";
  let slug = base;
  let n = 2;
  while (d.advocates.some((a) => a.eventId === eventId && a.slug === slug)) slug = `${base}-${n++}`;
  const id = `adv_${randomUUID().slice(0, 8)}`;
  d.advocates.push({
    ...input,
    id,
    eventId,
    slug,
    token: `tk_${randomUUID().replace(/-/g, "").slice(0, 16)}`,
    createdAt: new Date().toISOString(),
  });
  d.links.push(...linksFor(id));
  return "inserted";
}

// ---------- links / tracking ----------

export function getLink(code: string) {
  return db().links.find((l) => l.code === code) ?? null;
}
export function linksForAdvocate(advocateId: string) {
  return db().links.filter((l) => l.advocateId === advocateId);
}
export function recordClick(c: Omit<Click, "id">) {
  db().clicks.push({ ...c, id: randomUUID() });
}
export function recordConversion(c: Omit<Conversion, "id">) {
  db().conversions.push({ ...c, id: randomUUID() });
}
export function clicksForEvent(eventId: string) {
  return db().clicks.filter((c) => c.eventId === eventId);
}
export function conversionsForEvent(eventId: string) {
  return db().conversions.filter((c) => c.eventId === eventId);
}

/** Adds a burst of fake human traffic so the dashboard visibly moves during a demo. */
export function simulateBurst(eventId: string, clicks = 30) {
  const d = db();
  const advs = d.advocates.filter((a) => a.eventId === eventId);
  if (!advs.length) return;
  const rand = mulberry32(Date.now() % 2 ** 31);
  for (let i = 0; i < clicks; i++) {
    const weights: [Advocate, number][] = advs.map((a) => [a, (SIM_ACTIVITY[a.slug] ?? 0.4) + 0.05]);
    const total = weights.reduce((s, [, w]) => s + w, 0);
    const adv = pick(rand, weights.map(([a, w]) => [a, w / total] as [Advocate, number]));
    const channel = pick(rand, CHANNEL_WEIGHTS);
    const link = d.links.find((l) => l.advocateId === adv.id && l.channel === channel)!;
    const visitorId = randomUUID();
    const ts = new Date(Date.now() - Math.floor(rand() * 3600000)).toISOString();
    d.clicks.push({
      id: randomUUID(), code: link.code, advocateId: adv.id, eventId, channel, occurredAt: ts,
      referrer: null, userAgent: "Mozilla/5.0 (simulated)", ipHash: visitorId.slice(0, 16), visitorId,
      isBot: false, simulated: true,
    });
    if (rand() < 0.15) {
      const fn = FIRST[Math.floor(rand() * FIRST.length)];
      const ln = LAST[Math.floor(rand() * LAST.length)];
      d.conversions.push({
        id: randomUUID(), eventId, advocateId: adv.id, refCode: link.code, channel,
        name: `${fn} ${ln}`, email: `${fn}.${ln}@${BANKS[Math.floor(rand() * BANKS.length)]}.example`.toLowerCase(),
        occurredAt: ts, source: "simulated_hubspot_form", simulated: true,
      });
    }
  }
}
