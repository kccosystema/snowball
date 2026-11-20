import { readFile } from "node:fs/promises";
import path from "node:path";
import { fill, mergeContext, TEMPLATES } from "./templates";
import type { Advocate, EventRecord, ImageFormat } from "./types";

const NAVY = "#071351";
const NAVY_2 = "#0E1F73";
const GOLD = "#C9A227";
const INK_SOFT = "#C9CFEA";

let fontCache: Promise<{ name: string; data: Buffer; weight: 400 | 700 | 800; style: "normal" }[]> | null = null;
export function loadFonts() {
  if (!fontCache) {
    const dir = path.join(process.cwd(), "assets", "fonts");
    const f = (file: string) => readFile(path.join(dir, file));
    fontCache = Promise.all([
      f("lora-latin-700-normal.woff"),
      f("nunito-sans-latin-400-normal.woff"),
      f("nunito-sans-latin-700-normal.woff"),
      f("nunito-sans-latin-800-normal.woff"),
    ]).then(([lora, n4, n7, n8]) => [
      { name: "Lora", data: lora, weight: 700, style: "normal" },
      { name: "Nunito Sans", data: n4, weight: 400, style: "normal" },
      { name: "Nunito Sans", data: n7, weight: 700, style: "normal" },
      { name: "Nunito Sans", data: n8, weight: 800, style: "normal" },
    ]);
  }
  return fontCache;
}

function initials(a: Advocate) {
  return `${a.firstName[0] ?? ""}${a.lastName[0] ?? ""}`.toUpperCase();
}

function sizeFor(text: string, base: number, longAt = 40) {
  if (text.length > longAt * 1.6) return Math.round(base * 0.72);
  if (text.length > longAt) return Math.round(base * 0.85);
  return base;
}

function Avatar({ adv, size }: { adv: Advocate; size: number }) {
  if (adv.type === "sponsor") {
    // Sponsor "logo" placeholder: wordmark card.
    return (
      <div
        style={{
          width: size * 1.25,
          height: size * 0.8,
          borderRadius: 24,
          background: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          border: `6px solid ${GOLD}`,
        }}
      >
        <div style={{ display: "flex", color: NAVY, fontFamily: "Lora", fontWeight: 700, fontSize: size * 0.16, textAlign: "center", lineHeight: 1.1 }}>
          {adv.company}
        </div>
      </div>
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size,
        background: `linear-gradient(135deg, ${GOLD} 0%, #E9CF77 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 8,
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: size,
          background: NAVY_2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#FFFFFF",
          fontFamily: "Lora",
          fontWeight: 700,
          fontSize: size * 0.36,
        }}
      >
        {initials(adv)}
      </div>
    </div>
  );
}

function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.4 }}>
      <div style={{ width: size * 0.9, height: size * 0.9, borderRadius: size, background: GOLD, display: "flex" }} />
      <div style={{ display: "flex", color: "#FFFFFF", fontFamily: "Nunito Sans", fontWeight: 800, fontSize: size, letterSpacing: size * 0.12 }}>
        ALKAMI
      </div>
    </div>
  );
}

export function ShareGraphic({ event, adv, format }: { event: EventRecord; adv: Advocate; format: ImageFormat }) {
  const t = TEMPLATES[adv.type];
  const ctx = mergeContext(event, adv);
  const headline = fill(t.imageHeadline, ctx);
  const detail = fill(t.imageDetail, ctx);
  const showEventName = headline !== event.name;
  const person = adv.type === "sponsor" ? `${adv.company}` : `${adv.firstName} ${adv.lastName}`;
  const role = adv.type === "sponsor" ? `${adv.details.sponsorTier ?? ""} Sponsor`.trim() : `${adv.title}, ${adv.company}`;

  const bg = {
    background: `radial-gradient(circle at 85% 15%, ${NAVY_2} 0%, ${NAVY} 55%)`,
    color: "#FFFFFF",
    fontFamily: "Nunito Sans",
    display: "flex",
    width: "100%",
    height: "100%",
    position: "relative" as const,
  };

  const goldRule = (w: number) => <div style={{ width: w, height: 6, borderRadius: 3, background: GOLD, display: "flex" }} />;

  if (format === "linkedin") {
    return (
      <div style={{ ...bg, flexDirection: "column", padding: "56px 64px" }}>
        <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 56 }}>
          <Avatar adv={adv} size={250} />
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 14 }}>
            <div style={{ display: "flex", color: GOLD, fontWeight: 800, fontSize: 24, letterSpacing: 4, textTransform: "uppercase" }}>
              {t.eyebrow} {showEventName ? event.shortName : ""}
            </div>
            <div style={{ display: "flex", fontFamily: "Lora", fontWeight: 700, fontSize: sizeFor(headline, 54, 36), lineHeight: 1.12 }}>{headline}</div>
            {goldRule(96)}
            <div style={{ display: "flex", fontSize: 26, color: INK_SOFT }}>{detail}</div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 10 }}>
              <div style={{ display: "flex", fontSize: 30, fontWeight: 800 }}>{person}</div>
              <div style={{ display: "flex", fontSize: 22, color: INK_SOFT }}>{role}</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "2px solid rgba(255,255,255,0.15)", paddingTop: 22 }}>
          <Wordmark size={26} />
          <div style={{ display: "flex", fontSize: 24, fontWeight: 700 }}>
            {event.dateLabel} · {event.location}
          </div>
        </div>
      </div>
    );
  }

  const story = format === "story";
  return (
    <div style={{ ...bg, flexDirection: "column", alignItems: "center", padding: story ? "140px 90px" : "80px 80px", textAlign: "center" }}>
      <Wordmark size={story ? 40 : 32} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, justifyContent: "center", gap: story ? 34 : 22 }}>
        <Avatar adv={adv} size={story ? 380 : 280} />
        <div style={{ display: "flex", color: GOLD, fontWeight: 800, fontSize: story ? 38 : 30, letterSpacing: 5, textTransform: "uppercase", marginTop: 12 }}>
          {t.eyebrow}
        </div>
        {showEventName && (
          <div style={{ display: "flex", fontSize: story ? 44 : 34, fontWeight: 700, color: INK_SOFT }}>{event.name}</div>
        )}
        <div style={{ display: "flex", fontFamily: "Lora", fontWeight: 700, fontSize: sizeFor(headline, story ? 84 : 62, 30), lineHeight: 1.12, justifyContent: "center" }}>
          {headline}
        </div>
        {goldRule(story ? 140 : 110)}
        <div style={{ display: "flex", fontSize: story ? 38 : 30, color: INK_SOFT }}>{detail}</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: story ? 30 : 10 }}>
          <div style={{ display: "flex", fontSize: story ? 48 : 36, fontWeight: 800 }}>{person}</div>
          <div style={{ display: "flex", fontSize: story ? 32 : 26, color: INK_SOFT }}>{role}</div>
        </div>
      </div>
      <div style={{ display: "flex", fontSize: story ? 38 : 28, fontWeight: 700 }}>
        {event.dateLabel} · {event.location}
      </div>
      {story && (
        <div style={{ display: "flex", marginTop: 40, background: GOLD, color: NAVY, borderRadius: 999, padding: "22px 54px", fontSize: 36, fontWeight: 800 }}>
          Register now →
        </div>
      )}
    </div>
  );
}
