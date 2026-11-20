export const ADVOCATE_TYPES = ["speaker", "sponsor", "partner", "attendee", "employee"] as const;
export type AdvocateType = (typeof ADVOCATE_TYPES)[number];

export const CHANNELS = ["linkedin", "x", "email", "copy", "qr"] as const;
export type Channel = (typeof CHANNELS)[number];

export const IMAGE_FORMATS = {
  linkedin: { width: 1200, height: 627, label: "LinkedIn / X post", hint: "1200 × 627" },
  square: { width: 1080, height: 1080, label: "Square (Instagram, LinkedIn)", hint: "1080 × 1080" },
  story: { width: 1080, height: 1920, label: "Story (Instagram, LinkedIn)", hint: "1080 × 1920" },
} as const;
export type ImageFormat = keyof typeof IMAGE_FORMATS;

export type EventStatus = "draft" | "live" | "archived";

export interface EventRecord {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  startsAt: string; // ISO date
  endsAt: string;
  dateLabel: string;
  location: string;
  venue: string;
  isVirtual: boolean;
  status: EventStatus;
  highlights: string[];
}

export interface AdvocateDetails {
  sessionTitle?: string;
  sessionTime?: string;
  room?: string;
  boothNumber?: string;
  sponsorTier?: string;
}

export interface Advocate {
  id: string;
  eventId: string;
  slug: string;
  token: string; // private toolkit token (would be stored hashed in production)
  type: AdvocateType;
  firstName: string;
  lastName: string;
  title: string;
  company: string;
  email: string;
  details: AdvocateDetails;
  incentiveCode?: string;
  createdAt: string;
}

export interface TrackedLink {
  code: string;
  advocateId: string;
  channel: Channel;
}

export interface Click {
  id: string;
  code: string;
  advocateId: string;
  eventId: string;
  channel: Channel;
  occurredAt: string;
  referrer: string | null;
  userAgent: string;
  ipHash: string;
  visitorId: string;
  isBot: boolean;
  botReason?: string;
  simulated: boolean;
}

export interface Conversion {
  id: string;
  eventId: string;
  advocateId: string | null;
  refCode: string | null;
  channel: Channel | null;
  email: string;
  name: string;
  occurredAt: string;
  source: "simulated_hubspot_form";
  simulated: boolean;
}
