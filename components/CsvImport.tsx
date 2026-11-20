"use client";
import { useMemo, useState, useTransition } from "react";
import { importAdvocates, type ImportResult } from "@/app/admin/[eventSlug]/actions";
import { IMPORT_FIELDS, parseCsv, validateRow, type ImportRow } from "@/lib/import";
import { btn } from "./ui";

const SAMPLE = `Name,Last,Role,Email Address,Job Title,Organization,Talk,Time,Room,Booth #
Morgan,Lee,Speaker,morgan.lee@example.com,CTO,Mesa Credit Union,Fraud Without Friction,"Wed, Apr 14 · 3:00 PM",Room 110,
Riley,Chen,sponsor,riley.chen@example.com,CMO,Brightline Data,,,,322
Jamie,Ortiz,attendee,jamie.ortiz@example.com,Digital Banking Manager,First Coast Bank,,,,
Casey,Hall,speaker,casey.hall@example.com,COO,Pinecrest CU,,,,
Drew,Price,vip,drew.price@example.com,CEO,Union Valley Bank,,,,
Kendall,Fox,employee,not-an-email,Product Marketing,Alkami,,,,`;

function guess(header: string) {
  const h = header.trim().toLowerCase();
  return IMPORT_FIELDS.find((f) => f.aliases.includes(h))?.key ?? "";
}

export function CsvImport({ eventSlug, existingEmails }: { eventSlug: string; existingEmails: string[] }) {
  const [raw, setRaw] = useState<string[][] | null>(null);
  const [mapping, setMapping] = useState<Record<number, keyof ImportRow | "">>({});
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();

  const load = (text: string) => {
    const rows = parseCsv(text);
    setRaw(rows);
    setResult(null);
    setMapping(Object.fromEntries((rows[0] ?? []).map((h, i) => [i, guess(h)])));
  };

  const preview = useMemo(() => {
    if (!raw) return [];
    const existing = new Set(existingEmails.map((e) => e.toLowerCase()));
    return raw.slice(1).map((cells) => {
      const row: Partial<ImportRow> = {};
      cells.forEach((c, i) => {
        const k = mapping[i];
        if (k) row[k] = c;
      });
      const err = validateRow(row);
      const status = err && !err.startsWith("warn:") ? "error" : existing.has((row.email ?? "").toLowerCase()) ? "update" : "new";
      return { row: row as ImportRow, err: err?.replace(/^warn:/, "") ?? null, status };
    });
  }, [raw, mapping, existingEmails]);

  const missingRequired = IMPORT_FIELDS.filter((f) => f.required && !Object.values(mapping).includes(f.key));
  const valid = preview.filter((p) => p.status !== "error");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className={btn.navy + " cursor-pointer text-sm"}>
          Choose CSV file
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) load(await f.text());
            }}
          />
        </label>
        <button type="button" className={btn.ghost} onClick={() => load(SAMPLE)}>
          Use a sample messy CSV
        </button>
      </div>

      {raw && raw.length > 0 && (
        <>
          <div>
            <h3 className="font-bold text-navy">1. Map your columns</h3>
            <p className="text-sm text-ink-muted">We guessed based on the headers. Adjust anything that's off.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {raw[0].map((h, i) => (
                <label key={i} className="block rounded-xl border border-navy/10 p-3 text-sm">
                  <span className="font-mono text-xs text-ink-muted">Column “{h}”</span>
                  <select
                    value={mapping[i] ?? ""}
                    onChange={(e) => setMapping({ ...mapping, [i]: e.target.value as keyof ImportRow })}
                    className="mt-1 w-full rounded-lg border border-navy/20 bg-white px-2 py-1.5"
                  >
                    <option value="">Don't import</option>
                    {IMPORT_FIELDS.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label}
                        {f.required ? " *" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {missingRequired.length > 0 && (
              <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
                Map required fields: {missingRequired.map((f) => f.label).join(", ")}
              </p>
            )}
          </div>

          <div>
            <h3 className="font-bold text-navy">2. Review</h3>
            <p className="text-sm text-ink-muted">
              {preview.filter((p) => p.status === "new").length} new · {preview.filter((p) => p.status === "update").length} updates (matched by email) ·{" "}
              <span className="font-bold text-red-700">{preview.filter((p) => p.status === "error").length} with errors (skipped)</span>
            </p>
            <div className="mt-3 overflow-x-auto rounded-xl border border-navy/10">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-navy-50 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Company</th>
                    <th className="px-3 py-2">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/5">
                  {preview.map((p, i) => (
                    <tr key={i} className={p.status === "error" ? "bg-red-50" : ""}>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${p.status === "error" ? "bg-red-100 text-red-800" : p.status === "update" ? "bg-navy-100 text-navy" : "bg-emerald-100 text-emerald-900"}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {p.row.firstName} {p.row.lastName}
                      </td>
                      <td className="px-3 py-2 capitalize">{p.row.type}</td>
                      <td className="px-3 py-2 font-mono text-xs">{p.row.email}</td>
                      <td className="px-3 py-2">{p.row.company}</td>
                      <td className={`px-3 py-2 text-xs ${p.status === "error" ? "font-bold text-red-800" : "text-gold-dark"}`}>{p.err}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <button
            type="button"
            disabled={pending || missingRequired.length > 0 || valid.length === 0}
            className={btn.gold + " disabled:cursor-not-allowed disabled:opacity-50"}
            onClick={() =>
              start(async () => {
                const r = await importAdvocates(eventSlug, preview.map((p) => p.row));
                setResult(r);
                setRaw(null);
              })
            }
          >
            {pending ? "Importing…" : `Import ${valid.length} advocates`}
          </button>
        </>
      )}

      {result && (
        <p role="status" className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-900">
          Imported: {result.inserted} new, {result.updated} updated, {result.skipped.length} skipped. Each new advocate
          already has a landing page, toolkit, tracked links, and graphics.
        </p>
      )}
    </div>
  );
}
