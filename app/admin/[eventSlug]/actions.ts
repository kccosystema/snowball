"use server";
import { revalidatePath } from "next/cache";
import { getEventBySlug, resetDemo, simulateBurst, upsertAdvocate, type NewAdvocate } from "@/lib/store";
import { validateRow, type ImportRow } from "@/lib/import";
import type { AdvocateType } from "@/lib/types";

export async function simulateTraffic(eventSlug: string) {
  const event = getEventBySlug(eventSlug);
  if (event) simulateBurst(event.id, 40);
  revalidatePath(`/admin/${eventSlug}`);
}

export async function resetData(eventSlug: string) {
  resetDemo();
  revalidatePath(`/admin/${eventSlug}`, "layout");
}

export interface ImportResult {
  inserted: number;
  updated: number;
  skipped: { row: number; reason: string }[];
}

function toAdvocate(r: ImportRow): NewAdvocate {
  const type = r.type.trim().toLowerCase() as AdvocateType;
  return {
    type,
    firstName: r.firstName?.trim() ?? "",
    lastName: r.lastName?.trim() ?? "",
    title: r.title?.trim() ?? "",
    company: r.company?.trim() ?? "",
    email: r.email.trim(),
    details: {
      ...(r.sessionTitle ? { sessionTitle: r.sessionTitle.trim() } : {}),
      ...(r.sessionTime ? { sessionTime: r.sessionTime.trim() } : {}),
      ...(r.room ? { room: r.room.trim() } : {}),
      ...(r.boothNumber ? { boothNumber: r.boothNumber.trim(), sponsorTier: "Sponsor" } : {}),
    },
  };
}

export async function importAdvocates(eventSlug: string, rows: ImportRow[]): Promise<ImportResult> {
  const event = getEventBySlug(eventSlug);
  const result: ImportResult = { inserted: 0, updated: 0, skipped: [] };
  if (!event) return result;
  rows.forEach((r, i) => {
    const err = validateRow(r);
    if (err && !err.startsWith("warn:")) return result.skipped.push({ row: i + 1, reason: err });
    result[upsertAdvocate(event.id, toAdvocate(r))]++;
  });
  revalidatePath(`/admin/${eventSlug}`, "layout");
  return result;
}

export async function addAdvocate(eventSlug: string, formData: FormData) {
  const row = Object.fromEntries(formData.entries()) as unknown as ImportRow;
  if (row.type === "sponsor" && row.room) {
    row.boothNumber = row.room;
    row.room = undefined;
  }
  await importAdvocates(eventSlug, [row]);
}
