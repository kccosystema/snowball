import { clicksForEvent, conversionsForEvent, listAdvocates } from "./store";
import { ADVOCATE_TYPES, CHANNELS, type Advocate, type AdvocateType, type Channel } from "./types";

export interface Row {
  clicks: number;
  visitors: number;
  registrations: number;
  rate: number; // registrations / unique visitors
}

function row(clicks: number, visitors: Set<string>, registrations: number): Row {
  return { clicks, visitors: visitors.size, registrations, rate: visitors.size ? registrations / visitors.size : 0 };
}

export function eventStats(eventId: string) {
  const advocates = listAdvocates(eventId);
  const allClicks = clicksForEvent(eventId);
  const clicks = allClicks.filter((c) => !c.isBot);
  const conversions = conversionsForEvent(eventId);
  const attributed = conversions.filter((c) => c.advocateId);

  const visitorsAll = new Set(clicks.map((c) => c.visitorId));
  const totals = { ...row(clicks.length, visitorsAll, attributed.length), botsFiltered: allClicks.length - clicks.length, allRegistrations: conversions.length };

  const byAdvocate = advocates
    .map((a) => {
      const ac = clicks.filter((c) => c.advocateId === a.id);
      const r = row(ac.length, new Set(ac.map((c) => c.visitorId)), attributed.filter((c) => c.advocateId === a.id).length);
      return { advocate: a, ...r };
    })
    .sort((x, y) => y.registrations - x.registrations || y.clicks - x.clicks);

  const byType = ADVOCATE_TYPES.map((type) => {
    const ids = new Set(advocates.filter((a) => a.type === type).map((a) => a.id));
    const tc = clicks.filter((c) => ids.has(c.advocateId));
    return {
      type,
      advocates: ids.size,
      sharing: byAdvocate.filter((r) => r.advocate.type === type && r.clicks > 0).length,
      ...row(tc.length, new Set(tc.map((c) => c.visitorId)), attributed.filter((c) => c.advocateId && ids.has(c.advocateId)).length),
    };
  }).filter((t) => t.advocates > 0) as ({ type: AdvocateType; advocates: number; sharing: number } & Row)[];

  const byChannel = CHANNELS.map((channel) => {
    const cc = clicks.filter((c) => c.channel === channel);
    return { channel, ...row(cc.length, new Set(cc.map((c) => c.visitorId)), attributed.filter((c) => c.channel === channel).length) };
  }) as ({ channel: Channel } & Row)[];

  // Daily series, last 30 days.
  const days: { date: string; clicks: number; registrations: number }[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    days.push({ date: d, clicks: 0, registrations: 0 });
  }
  const idx = new Map(days.map((d, i) => [d.date, i]));
  for (const c of clicks) {
    const i = idx.get(c.occurredAt.slice(0, 10));
    if (i !== undefined) days[i].clicks++;
  }
  for (const c of attributed) {
    const i = idx.get(c.occurredAt.slice(0, 10));
    if (i !== undefined) days[i].registrations++;
  }

  const notSharing = byAdvocate.filter((r) => r.clicks === 0).map((r) => r.advocate);
  const recent = [...conversions].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)).slice(0, 8);

  return { totals, byAdvocate, byType, byChannel, days, notSharing, recent };
}

export function advocateStats(eventId: string, advocate: Advocate) {
  const clicks = clicksForEvent(eventId).filter((c) => c.advocateId === advocate.id && !c.isBot);
  const regs = conversionsForEvent(eventId).filter((c) => c.advocateId === advocate.id).length;
  return row(clicks.length, new Set(clicks.map((c) => c.visitorId)), regs);
}

export const CHANNEL_LABELS: Record<Channel, string> = {
  linkedin: "LinkedIn",
  x: "X",
  email: "Email",
  copy: "Copied link",
  qr: "QR code",
};

export function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}
