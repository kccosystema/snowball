import Link from "next/link";
import { DailyBars, HBarList } from "@/components/charts";
import { btn, Initials, TypeBadge } from "@/components/ui";
import { CHANNEL_LABELS, eventStats, pct } from "@/lib/stats";
import { getAdvocateById, getEventBySlug } from "@/lib/store";
import { TEMPLATES } from "@/lib/templates";
import { resetData, simulateTraffic } from "./actions";

export const dynamic = "force-dynamic";

function Kpi({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-ink-muted">{label}</p>
      <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-navy">{value}</p>
      {note && <p className="mt-1 text-xs text-ink-muted">{note}</p>}
    </div>
  );
}

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-navy">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function Dashboard({ params }: { params: Promise<{ eventSlug: string }> }) {
  const { eventSlug } = await params;
  const event = getEventBySlug(eventSlug)!;
  const s = eventStats(event.id);
  const share = s.totals.allRegistrations ? s.totals.registrations / s.totals.allRegistrations : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-navy">Campaign dashboard</h1>
          <p className="text-ink-muted">Last 6 weeks of advocate activity. Bot and link-preview clicks are excluded.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={simulateTraffic.bind(null, event.slug)}>
            <button className={btn.navy + " text-sm"}>⚡ Simulate a traffic burst</button>
          </form>
          <a href={`/admin/${event.slug}/export/stats`} className={btn.ghost}>
            Export CSV
          </a>
          <form action={resetData.bind(null, event.slug)}>
            <button className={btn.ghost}>Reset demo</button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Kpi label="Clicks" value={s.totals.clicks.toLocaleString()} note={`${s.totals.botsFiltered} bot/preview clicks filtered`} />
        <Kpi label="Unique visitors" value={s.totals.visitors.toLocaleString()} />
        <Kpi label="Registrations from advocates" value={s.totals.registrations} />
        <Kpi label="Visitor → registration" value={pct(s.totals.rate)} />
        <Kpi label="Share of all registrations" value={pct(share)} note={`${s.totals.allRegistrations} total registrations`} />
      </div>

      <Card title="Daily clicks (last 30 days)">
        <DailyBars data={s.days} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Registrations by advocate type">
          <HBarList
            valueLabel="reg."
            rows={s.byType.map((t) => ({
              label: TEMPLATES[t.type].label + "s",
              value: t.registrations,
              sub: `${t.clicks} clicks · ${t.sharing}/${t.advocates} sharing`,
            }))}
          />
        </Card>
        <Card title="Clicks by channel">
          <HBarList
            valueLabel="clicks"
            rows={s.byChannel.map((c) => ({ label: CHANNEL_LABELS[c.channel], value: c.clicks, sub: `${c.registrations} reg.` }))}
          />
        </Card>
      </div>

      <Card title="Advocate leaderboard" action={<Link href={`/admin/${event.slug}/advocates`} className="text-sm font-bold text-navy underline">Manage advocates</Link>}>
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-navy/10 text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-2 sm:px-6">#</th>
                <th scope="col" className="py-2">Advocate</th>
                <th scope="col" className="py-2">Type</th>
                <th scope="col" className="py-2 text-right">Clicks</th>
                <th scope="col" className="py-2 text-right">Visitors</th>
                <th scope="col" className="py-2 text-right">Reg.</th>
                <th scope="col" className="px-5 py-2 text-right sm:px-6">Conv.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/5">
              {s.byAdvocate.map((r, i) => (
                <tr key={r.advocate.id} className={r.clicks === 0 ? "text-ink-muted" : ""}>
                  <td className="px-5 py-3 font-bold tabular-nums sm:px-6">{i < 3 && r.registrations > 0 ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <Initials first={r.advocate.firstName} last={r.advocate.lastName} size="sm" />
                      <div>
                        <Link href={`/t/${r.advocate.token}`} className="font-bold text-navy hover:underline">
                          {r.advocate.firstName} {r.advocate.lastName}
                        </Link>
                        <p className="text-xs text-ink-muted">{r.advocate.company}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <TypeBadge type={r.advocate.type} />
                  </td>
                  <td className="py-3 text-right tabular-nums">{r.clicks}</td>
                  <td className="py-3 text-right tabular-nums">{r.visitors}</td>
                  <td className="py-3 text-right font-bold tabular-nums text-navy">{r.registrations}</td>
                  <td className="px-5 py-3 text-right tabular-nums sm:px-6">{r.visitors ? pct(r.rate) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Haven't shared yet">
          {s.notSharing.length === 0 ? (
            <p className="text-ink-muted">Everyone has shared at least once. 🎉</p>
          ) : (
            <>
              <ul className="space-y-2">
                {s.notSharing.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2">
                    <span>
                      <span className="font-bold">
                        {a.firstName} {a.lastName}
                      </span>{" "}
                      <span className="text-sm text-ink-muted">· {a.company}</span>
                    </span>
                    <TypeBadge type={a.type} />
                  </li>
                ))}
              </ul>
              <Link href={`/admin/${event.slug}/outreach?segment=not-sharing`} className={btn.ghost + " mt-4"}>
                Export reminder list
              </Link>
            </>
          )}
        </Card>
        <Card title="Latest registrations">
          <ul className="space-y-2 text-sm">
            {s.recent.map((c) => {
              const a = c.advocateId ? getAdvocateById(c.advocateId) : null;
              return (
                <li key={c.id} className="flex items-center justify-between gap-3">
                  <span>
                    <span className="font-bold">{c.name}</span>{" "}
                    <span className="text-ink-muted">{a ? `via ${a.firstName} ${a.lastName} (${CHANNEL_LABELS[c.channel!]})` : "organic"}</span>
                    {!c.simulated && <span className="ml-1 rounded bg-gold-light px-1.5 text-xs font-bold text-navy">live</span>}
                  </span>
                  <time className="shrink-0 text-xs text-ink-muted" dateTime={c.occurredAt}>
                    {new Date(c.occurredAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </time>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
