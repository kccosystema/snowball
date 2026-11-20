import type { Advocate, AdvocateType, EventRecord } from "./types";

/**
 * Copy templates per advocate type. Merge fields use {{field}} syntax.
 * In the full build these live in a `templates` table and are editable in the admin.
 */
export interface TypeTemplate {
  label: string;
  eyebrow: string; // small caps line on images, e.g. "I'M SPEAKING AT"
  landingHeadline: string;
  landingSubhead: string;
  imageHeadline: string;
  imageDetail: string;
  ctaLabel: string;
  posts: { linkedin: string; x: string; emailSubject: string; emailBody: string };
}

export const TEMPLATES: Record<AdvocateType, TypeTemplate> = {
  speaker: {
    label: "Speaker",
    eyebrow: "I'm speaking at",
    landingHeadline: "Join me at {{eventName}}",
    landingSubhead: "I'm speaking on “{{sessionTitle}}” — and I'd love to see you in the room.",
    imageHeadline: "{{sessionTitle}}",
    imageDetail: "{{sessionTime}} · {{room}}",
    ctaLabel: "Register to attend",
    posts: {
      linkedin:
        "I'm excited to be speaking at {{eventName}} in {{location}} ({{dateLabel}})! 🎤\n\nMy session, “{{sessionTitle}},” digs into what's actually working for financial institutions right now. If you're building the future of digital banking, I'd love for you to join me.\n\nRegister here: {{link}}\n\n#DigitalBanking #Fintech",
      x: "I'm speaking at {{eventName}} — “{{sessionTitle}}.” Join me in {{location}}, {{dateLabel}}: {{link}}",
      emailSubject: "Join me at {{eventName}}?",
      emailBody:
        "Hi there,\n\nI'm speaking at {{eventName}} ({{dateLabel}}, {{location}}) on “{{sessionTitle}}.” I think you'd get a lot out of the event and I'd love to connect in person.\n\nYou can register here: {{link}}\n\nHope to see you there,\n{{firstName}}",
    },
  },
  sponsor: {
    label: "Sponsor",
    eyebrow: "Visit us at",
    landingHeadline: "Meet {{company}} at {{eventName}}",
    landingSubhead: "Find us at booth {{boothNumber}} — stop by and see what we're building for financial institutions.",
    imageHeadline: "Booth {{boothNumber}}",
    imageDetail: "Ask for {{firstName}} {{lastName}}, {{title}}",
    ctaLabel: "Register and visit our booth",
    posts: {
      linkedin:
        "{{company}} is proud to sponsor {{eventName}} in {{location}}, {{dateLabel}}! 🎉\n\nCome find us at booth {{boothNumber}} — we'd love to show you what we've been working on.\n\nRegister here: {{link}}\n\n#DigitalBanking #Fintech",
      x: "{{company}} is at {{eventName}}, booth {{boothNumber}}. See you in {{location}}! {{link}}",
      emailSubject: "See you at booth {{boothNumber}}?",
      emailBody:
        "Hi there,\n\n{{company}} is sponsoring {{eventName}} ({{dateLabel}}, {{location}}). Come visit us at booth {{boothNumber}}!\n\nRegister here: {{link}}\n\nBest,\n{{firstName}}",
    },
  },
  partner: {
    label: "Partner",
    eyebrow: "Join us at",
    landingHeadline: "Join {{company}} at {{eventName}}",
    landingSubhead: "We're partnering with Alkami at {{eventName}}. Let's connect in {{location}}.",
    imageHeadline: "{{eventName}}",
    imageDetail: "{{dateLabel}} · {{location}}",
    ctaLabel: "Register to attend",
    posts: {
      linkedin:
        "{{company}} will be at {{eventName}} in {{location}}, {{dateLabel}}. If you're there, let's connect!\n\nRegister here: {{link}}\n\n#DigitalBanking",
      x: "Heading to {{eventName}} with {{company}}. Join us in {{location}}: {{link}}",
      emailSubject: "Will you be at {{eventName}}?",
      emailBody:
        "Hi there,\n\nI'll be at {{eventName}} ({{dateLabel}}, {{location}}) and would love to meet up.\n\nRegister here: {{link}}\n\nBest,\n{{firstName}}",
    },
  },
  attendee: {
    label: "Attendee",
    eyebrow: "I'm attending",
    landingHeadline: "I'll be at {{eventName}} — join me",
    landingSubhead: "I'm heading to {{location}} for {{eventName}}. It'd be great to see you there.",
    imageHeadline: "{{eventName}}",
    imageDetail: "{{dateLabel}} · {{location}}",
    ctaLabel: "Register to attend",
    posts: {
      linkedin:
        "I'm heading to {{eventName}} in {{location}}, {{dateLabel}}! Looking forward to learning from peers across the industry.\n\nWho else is going? Register here: {{link}}\n\n#DigitalBanking",
      x: "I'll be at {{eventName}} in {{location}}, {{dateLabel}}. Who's coming? {{link}}",
      emailSubject: "Going to {{eventName}}?",
      emailBody:
        "Hi there,\n\nI'm attending {{eventName}} ({{dateLabel}}, {{location}}) — want to go together?\n\nRegister here: {{link}}\n\n{{firstName}}",
    },
  },
  employee: {
    label: "Employee",
    eyebrow: "See you at",
    landingHeadline: "See you at {{eventName}}",
    landingSubhead: "I'll be onsite in {{location}} with the Alkami team — let's connect.",
    imageHeadline: "{{eventName}}",
    imageDetail: "{{dateLabel}} · {{location}}",
    ctaLabel: "Register to attend",
    posts: {
      linkedin:
        "{{eventName}} is coming to {{location}}, {{dateLabel}}! I'll be there with the Alkami team — if you're building the future of digital banking, you should be too.\n\nRegister here: {{link}}\n\n#DigitalBanking #Alkami",
      x: "{{eventName}} — {{location}}, {{dateLabel}}. Come say hi: {{link}}",
      emailSubject: "Join us at {{eventName}}",
      emailBody:
        "Hi there,\n\nI'd love for you to join us at {{eventName}} ({{dateLabel}}, {{location}}). It's our biggest event of the year.\n\nRegister here: {{link}}\n\nThanks,\n{{firstName}}",
    },
  },
};

export function mergeContext(event: EventRecord, adv: Advocate, link = "") {
  return {
    eventName: event.name,
    eventShortName: event.shortName,
    dateLabel: event.dateLabel,
    location: event.location,
    venue: event.venue,
    firstName: adv.firstName,
    lastName: adv.lastName,
    fullName: `${adv.firstName} ${adv.lastName}`,
    title: adv.title,
    company: adv.company,
    sessionTitle: adv.details.sessionTitle ?? "",
    sessionTime: adv.details.sessionTime ?? "",
    room: adv.details.room ?? "",
    boothNumber: adv.details.boothNumber ?? "",
    sponsorTier: adv.details.sponsorTier ?? "",
    link,
  };
}

export function fill(template: string, ctx: Record<string, string>) {
  return template
    .replace(/\{\{(\w+)\}\}/g, (_, k: string) => ctx[k] ?? "")
    .replace(/\s·\s(?=$|\n)/g, "") // tidy "x · " when a field is empty
    .replace(/^\s·\s/, "");
}
