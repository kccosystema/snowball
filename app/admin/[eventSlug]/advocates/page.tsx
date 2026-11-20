import Link from "next/link";
import { CsvImport } from "@/components/CsvImport";
import { btn, Initials, TypeBadge } from "@/components/ui";
import { getEventBySlug, listAdvocates, linksForAdvocate } from "@/lib/store";
import { ADVOCATE_TYPES } from "@/lib/types";
import { addAdvocate } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdvocatesPage({ params }: { params: Promise<{ eventSlug: string }> }) {
  const { eventSlug } = await params;
  const event = getEventBySlug(eventSlug)!;
  const advocates = listAdvocates(event.id);
  const input = "mt-1 w-full rounded-lg border border-navy/20 px-3 py-2 text-sm";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-navy">Advocates</h1>
        <p className="text-ink-muted">{advocates.length} people promoting this event. Each gets a page, toolkit, tracked links, and graphics automatically.</p>
      </div>

      <section className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-navy/10 text-xs uppercase tracking-wide text-ink-muted">
            <tr>
              <th className="px-5 py-3">Advocate</th>
              <th className="py-3">Type</th>
              <th className="py-3">Details</th>
              <th className="py-3">Short link</th>
              <th className="px-5 py-3 text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {advocates.map((a) => {
              const code = linksForAdvocate(a.id).find((l) => l.channel === "copy")!.code;
              return (
                <tr key={a.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Initials first={a.firstName || a.company} last={a.lastName} size="sm" />
                      <div>
                        <p className="font-bold text-navy">
                          {a.firstName} {a.lastName}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {a.title}
                          {a.title && a.company ? ", " : ""}
                          {a.company}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <TypeBadge type={a.type} />
                  </td>
                  <td className="max-w-xs py-3 text-xs text-ink-muted">
                    {a.details.sessionTitle ?? (a.details.boothNumber ? `Booth ${a.details.boothNumber}` : "—")}
                  </td>
                  <td className="py-3 font-mono text-xs">/r/{code}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link href={`/e/${event.slug}/${a.slug}`} className="rounded-full border border-navy/20 px-3 py-1 text-xs font-bold text-navy hover:bg-navy-50">
                        Page
                      </Link>
                      <Link href={`/t/${a.token}`} className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-white hover:bg-navy-800">
                        Toolkit
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-navy">Add one advocate</h2>
          <form action={addAdvocate.bind(null, event.slug)} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold text-navy sm:col-span-2">
              Type
              <select name="type" className={input} defaultValue="speaker">
                {ADVOCATE_TYPES.map((t) => (
                  <option key={t} value={t} className="capitalize">
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold text-navy">
              First name
              <input name="firstName" required className={input} />
            </label>
            <label className="text-sm font-bold text-navy">
              Last name
              <input name="lastName" className={input} />
            </label>
            <label className="text-sm font-bold text-navy sm:col-span-2">
              Email
              <input name="email" type="email" required className={input} />
            </label>
            <label className="text-sm font-bold text-navy">
              Title
              <input name="title" className={input} />
            </label>
            <label className="text-sm font-bold text-navy">
              Company
              <input name="company" className={input} />
            </label>
            <label className="text-sm font-bold text-navy sm:col-span-2">
              Session title <span className="font-normal text-ink-muted">(speakers)</span>
              <input name="sessionTitle" className={input} />
            </label>
            <label className="text-sm font-bold text-navy">
              Session time
              <input name="sessionTime" placeholder="Wed, Apr 14 · 2:00 PM" className={input} />
            </label>
            <label className="text-sm font-bold text-navy">
              Room / Booth #
              <input name="room" placeholder="Room 204" className={input} />
            </label>
            <div className="text-xs text-ink-muted sm:col-span-2">Headshot and logo uploads come in the real build. The prototype uses initials.</div>
            <button className={btn.navy + " text-sm sm:col-span-2"}>Add advocate</button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-navy">Import from CSV</h2>
          <p className="mb-4 text-sm text-ink-muted">Any column names work. You'll map them and see problems before anything is saved.</p>
          <CsvImport eventSlug={event.slug} existingEmails={advocates.map((a) => a.email)} />
        </section>
      </div>
    </div>
  );
}
