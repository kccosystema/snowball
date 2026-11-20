# Alkami Advocate Hub (prototype)

A clickable prototype of a peer-to-peer event promotion tool. Speakers, sponsors, partners, attendees and employees each get a
personalized landing page, shareable graphics and tracked links, and marketing sees who actually drives registrations.

> **This is a prototype with simulated data.** It has no database, no login and no HubSpot connection. Everything lives in
> server memory and resets when the server restarts. Its job is to help the team figure out what they want before anything gets built
> for real.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No environment variables are needed. Open `/` for a 5-minute guided demo tour.

## What's in it

| Page | Who it's for | What it shows |
|---|---|---|
| `/` | Anyone | Demo tour with links to every step |
| `/admin/client-conference-2027` | Marketing | Dashboard: clicks, unique visitors, registrations, conversion, by type/channel, leaderboard, "haven't shared yet", CSV export, **Simulate a traffic burst**, **Reset demo** |
| `/admin/.../advocates` | Marketing | Advocate list, add one by hand, **CSV import with column mapping and validation preview** (try "Use a sample messy CSV") |
| `/admin/.../templates` | Marketing | Every advocate type's graphics (3 sizes) and copy, with merge fields |
| `/admin/.../outreach` | Marketing | HubSpot-ready CSV of toolkit links, a reminder segment, and suggested email copy |
| `/t/[token]` | Advocate | Private toolkit: download graphics, editable LinkedIn/X/email posts with tracked links, one-click share, QR code, VIP code, personal stats |
| `/e/[event]/[advocate]` | Their network | Personalized, server-rendered landing page with OG/Twitter tags, so the shared link previews with the advocate's graphic |
| `/r/[code]` | Their network | Tracked short link: logs the click (bot/preview filtering, hashed IP), sets a cookie, redirects with UTMs + `ref` |
| `/register/[event]` | Their network | **Simulated HubSpot form.** Its hidden `advocate_ref` field credits the registration to the advocate |
| `/og/[advocateId]/[linkedin\|square\|story]` | Crawlers + downloads | Dynamically generated share image (1200×627, 1080×1080, 1080×1920) |

The demo event has 10 fictional advocates and about 6 weeks of generated activity. Two advocates have deliberately never shared, so the
"haven't shared yet" list has content.

## Try the full loop

1. On `/`, click **Try the full loop**. That's Jordan's LinkedIn tracked link.
2. Click **Register to attend** on Jordan's page and submit the fake form.
3. The confirmation says the registration was credited to Jordan (LinkedIn). The dashboard count goes up by one and shows it under
   "Latest registrations" with a **live** tag.

## Testing the LinkedIn / X preview for real

Link previews need a public URL. Deploy to Vercel (`vercel` or import the repo; no settings needed), then paste an advocate's `/r/...` or
`/e/...` link into the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/). Turn off Vercel Deployment Protection for that
deployment, or LinkedIn's crawler gets a login page.

Caveat on Vercel: the in-memory store is per serverless instance, so clicks and registrations you make may not always show up on the
dashboard right away. That's fine for a demo of the concept. The real build replaces this with a database.

## How it's put together

- Next.js 16 (App Router, TypeScript), Tailwind CSS v4, `next/og` (Satori) for images. Fonts (Lora, Nunito Sans) are bundled locally.
- `lib/store.ts`: the in-memory "database" and simulated history. Its functions mirror the queries a real Supabase layer would need.
- `lib/templates.ts`: per-type copy with `{{mergeFields}}`. `lib/share-image.tsx` holds the image layouts.
- `lib/stats.ts` (reporting), `lib/bots.ts` (bot filter), `lib/import.ts` (CSV parse, column aliases, validation).

## Not in the prototype (planned for the real build)

Supabase (Postgres + RLS + Storage), magic-link login for @alkami.com, headshot/logo uploads (initials and wordmarks stand in), editable
templates, real HubSpot form attribution (scheduled sync with a pluggable registration-source adapter), HubSpot API sends, and multiple
events. The schema and phase plan for that build are in the project conversation.
