"use server";
import { redirect } from "next/navigation";
import { getEventBySlug, getLink, recordConversion } from "@/lib/store";

/** Stand-in for the HubSpot form submission + sync job: records a conversion attributed via advocate_ref. */
export async function submitRegistration(formData: FormData) {
  const eventSlug = String(formData.get("eventSlug") ?? "");
  const event = getEventBySlug(eventSlug);
  if (!event) redirect("/");
  const first = String(formData.get("firstname") ?? "").trim();
  const last = String(formData.get("lastname") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const ref = String(formData.get("advocate_ref") ?? "").trim() || null;
  if (!first || !email) redirect(`/register/${eventSlug}?ref=${ref ?? ""}&error=1`);
  const link = ref ? getLink(ref) : null;
  recordConversion({
    eventId: event.id,
    advocateId: link?.advocateId ?? null,
    refCode: link ? ref : null,
    channel: link?.channel ?? null,
    name: `${first} ${last}`.trim(),
    email,
    occurredAt: new Date().toISOString(),
    source: "simulated_hubspot_form",
    simulated: false,
  });
  redirect(`/register/${eventSlug}?done=1&ref=${ref ?? ""}`);
}
