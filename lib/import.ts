import { ADVOCATE_TYPES, type AdvocateType } from "./types";

export interface ImportRow {
  type: string;
  firstName: string;
  lastName: string;
  title: string;
  company: string;
  email: string;
  sessionTitle?: string;
  sessionTime?: string;
  room?: string;
  boothNumber?: string;
}

export const IMPORT_FIELDS: { key: keyof ImportRow; label: string; required?: boolean; aliases: string[] }[] = [
  { key: "type", label: "Advocate type", required: true, aliases: ["type", "advocate type", "role", "category"] },
  { key: "firstName", label: "First name", required: true, aliases: ["name", "first", "first name", "firstname", "given name"] },
  { key: "lastName", label: "Last name", aliases: ["last", "last name", "lastname", "surname", "family name"] },
  { key: "email", label: "Email", required: true, aliases: ["email", "email address", "e-mail", "work email"] },
  { key: "title", label: "Job title", aliases: ["title", "job title", "position"] },
  { key: "company", label: "Company", aliases: ["company", "organization", "institution", "fi", "company name"] },
  { key: "sessionTitle", label: "Session title (speakers)", aliases: ["session", "session title", "talk", "talk title"] },
  { key: "sessionTime", label: "Session time (speakers)", aliases: ["session time", "time", "when", "slot"] },
  { key: "room", label: "Room (speakers)", aliases: ["room", "location", "stage"] },
  { key: "boothNumber", label: "Booth # (sponsors)", aliases: ["booth", "booth number", "booth #", "booth no"] },
];

export function validateRow(r: Partial<ImportRow>): string | null {
  if (!r.firstName?.trim() && !r.company?.trim()) return "Needs a name or company";
  if (!r.email?.trim()) return "Missing email";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) return "Invalid email";
  if (!ADVOCATE_TYPES.includes(r.type?.trim().toLowerCase() as AdvocateType))
    return `Unknown type “${r.type ?? ""}” (use ${ADVOCATE_TYPES.join(", ")})`;
  if (r.type?.trim().toLowerCase() === "speaker" && !r.sessionTitle?.trim()) return "warn:Speaker has no session title";
  return null;
}

/** Minimal RFC 4180-ish CSV parser (quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function toCsv(rows: (string | number)[][]) {
  return rows.map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(",")).join("\n");
}
