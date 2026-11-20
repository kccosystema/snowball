import { btn } from "@/components/ui";
import { eventStats } from "@/lib/stats";
import { getEventBySlug, listAdvocates } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function OutreachPage({ params, searchParams }: { params: Promise<{ eventSlug: string }>; searchParams: Promise<{ segment?: string }> }) {
  const { eventSlug } = await params;
  const { segment } = await searchParams;
  const event = getEventBySlug(eventSlug)!;
  const total = listAdvocates(event.id).length;
  const notSharing = eventStats(event.id).notSharing.length;

  const steps = [
    ["Export the list", "Download the CSV below. It has each advocate's email, toolkit link, page link, and short link."],
    ["Import into HubSpot", "Import it as contacts and map toolkit_url to a custom contact property (e.g. “Advocate toolkit URL”)."],
    ["Send the email", "Build a HubSpot email with a personalization token for the toolkit URL. Send one version per advocate type if you like."],
    ["Nudge", "A week later, export the “haven't shared yet” segment and send a friendly reminder."],
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-navy">Outreach</h1>
        <p className="max-w-3xl text-ink-muted">
          Send each advocate their private toolkit link using your normal HubSpot email process. (Sending directly through the HubSpot API is a
          later option.)
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className={`rounded-2xl bg-white p-6 shadow-sm ${!segment ? "ring-2 ring-gold" : ""}`}>
          <h2 className="text-lg font-bold text-navy">Toolkit invitation</h2>
          <p className="mt-1 text-sm text-ink-muted">All {total} advocates</p>
          <a href={`/admin/${event.slug}/export/toolkits`} className={btn.navy + " mt-4 text-sm"}>
            Download HubSpot CSV
          </a>
        </section>
        <section className={`rounded-2xl bg-white p-6 shadow-sm ${segment === "not-sharing" ? "ring-2 ring-gold" : ""}`}>
          <h2 className="text-lg font-bold text-navy">Reminder: haven't shared yet</h2>
          <p className="mt-1 text-sm text-ink-muted">{notSharing} advocates with zero clicks</p>
          <a href={`/admin/${event.slug}/export/toolkits?segment=not-sharing`} className={btn.navy + " mt-4 text-sm"}>
            Download reminder CSV
          </a>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-navy">How to send</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-4">
          {steps.map(([title, body], i) => (
            <li key={title} className="rounded-xl bg-navy-50 p-4">
              <span className="font-heading text-2xl font-bold text-gold-dark">{i + 1}</span>
              <p className="mt-1 font-bold text-navy">{title}</p>
              <p className="mt-1 text-sm text-ink-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-navy">Suggested email copy</h2>
        <div className="mt-3 rounded-xl border border-navy/10 p-5 text-sm leading-relaxed">
          <p>
            <strong>Subject:</strong> Your personal promo kit for {event.name}
          </p>
          <hr className="my-3 border-navy/10" />
          <p>Hi {"{{ contact.firstname }}"},</p>
          <p className="mt-2">
            Thank you for being part of {event.name}! We made a personalized kit to help you invite your network: custom graphics, ready-to-post
            copy, and your own registration link.
          </p>
          <p className="mt-2">
            <span className="rounded bg-gold px-3 py-1 font-bold text-navy">Open my toolkit → {"{{ contact.advocate_toolkit_url }}"}</span>
          </p>
          <p className="mt-2">It takes about two minutes. Thank you!</p>
        </div>
      </section>
    </div>
  );
}
