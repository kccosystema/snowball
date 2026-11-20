import { getEventBySlug, listAdvocates } from "@/lib/store";
import { fill, mergeContext, TEMPLATES } from "@/lib/templates";
import { ADVOCATE_TYPES, IMAGE_FORMATS, type ImageFormat } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TemplatesPage({ params }: { params: Promise<{ eventSlug: string }> }) {
  const { eventSlug } = await params;
  const event = getEventBySlug(eventSlug)!;
  const advocates = listAdvocates(event.id);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-navy">Templates</h1>
        <p className="max-w-3xl text-ink-muted">
          One template per advocate type. Merge fields like <code className="font-mono">{"{{sessionTitle}}"}</code> are filled in for each person.
          Previews use a real advocate of each type. <em>In the full build these are editable here, with a live preview.</em>
        </p>
      </div>
      {ADVOCATE_TYPES.map((type) => {
        const sample = advocates.find((a) => a.type === type);
        if (!sample) return null;
        const t = TEMPLATES[type];
        const ctx = mergeContext(event, sample, "https://…/r/abc123");
        return (
          <section key={type} className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-bold text-navy">{t.label} template</h2>
              <p className="text-sm text-ink-muted">
                Previewing as {sample.firstName} {sample.lastName}
              </p>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-[2fr_1fr_0.62fr]">
              {(Object.keys(IMAGE_FORMATS) as ImageFormat[]).map((f) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={f} src={`/og/${sample.id}/${f}`} alt={`${t.label} ${f} preview`} loading="lazy" className="h-auto w-full rounded-lg border border-navy/10" />
              ))}
            </div>
            <dl className="mt-5 grid gap-4 text-sm md:grid-cols-2">
              <div>
                <dt className="font-bold text-navy">Landing headline</dt>
                <dd className="font-mono text-xs text-ink-muted">{t.landingHeadline}</dd>
                <dd className="mt-1">{fill(t.landingHeadline, ctx)}</dd>
              </div>
              <div>
                <dt className="font-bold text-navy">Landing subhead</dt>
                <dd className="font-mono text-xs text-ink-muted">{t.landingSubhead}</dd>
                <dd className="mt-1">{fill(t.landingSubhead, ctx)}</dd>
              </div>
              <div className="md:col-span-2">
                <dt className="font-bold text-navy">LinkedIn post</dt>
                <dd className="mt-1 whitespace-pre-line rounded-xl bg-navy-50 p-3">{fill(t.posts.linkedin, ctx)}</dd>
              </div>
            </dl>
          </section>
        );
      })}
    </div>
  );
}
