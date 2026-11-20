import { toCsv } from "@/lib/import";
import { eventStats } from "@/lib/stats";
import { getEventBySlug, linksForAdvocate, listAdvocates } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ eventSlug: string; kind: string }> }) {
  const { eventSlug, kind } = await params;
  const event = getEventBySlug(eventSlug);
  if (!event) return new Response("Not found", { status: 404 });
  const origin = new URL(req.url).origin;
  const url = new URL(req.url);
  let rows: (string | number)[][];

  if (kind === "stats") {
    const s = eventStats(event.id);
    rows = [
      ["rank", "first_name", "last_name", "company", "type", "clicks", "unique_visitors", "registrations", "conversion_rate"],
      ...s.byAdvocate.map((r, i) => [i + 1, r.advocate.firstName, r.advocate.lastName, r.advocate.company, r.advocate.type, r.clicks, r.visitors, r.registrations, r.rate.toFixed(4)]),
    ];
  } else if (kind === "toolkits") {
    const notSharing = url.searchParams.get("segment") === "not-sharing" ? new Set(eventStats(event.id).notSharing.map((a) => a.id)) : null;
    rows = [
      ["email", "firstname", "lastname", "company", "advocate_type", "toolkit_url", "landing_page_url", "short_link"],
      ...listAdvocates(event.id)
        .filter((a) => !notSharing || notSharing.has(a.id))
        .map((a) => [
          a.email,
          a.firstName,
          a.lastName,
          a.company,
          a.type,
          `${origin}/t/${a.token}`,
          `${origin}/e/${event.slug}/${a.slug}`,
          `${origin}/r/${linksForAdvocate(a.id).find((l) => l.channel === "copy")!.code}`,
        ]),
    ];
  } else return new Response("Not found", { status: 404 });

  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}-${kind}${url.searchParams.get("segment") ? "-" + url.searchParams.get("segment") : ""}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
