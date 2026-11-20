const BOT_PATTERNS: [RegExp, string][] = [
  [/linkedinbot/i, "linkedin-preview"],
  [/twitterbot/i, "x-preview"],
  [/facebookexternalhit|facebot/i, "facebook-preview"],
  [/slackbot|slack-imgproxy/i, "slack-preview"],
  [/discordbot|telegrambot|whatsapp|skypeuripreview|teams/i, "chat-preview"],
  [/googlebot|bingbot|duckduckbot|yandex|baiduspider|applebot/i, "search-crawler"],
  [/headlesschrome|phantomjs|puppeteer|playwright/i, "headless"],
  [/curl|wget|python-requests|httpclient|okhttp|go-http-client|axios|node-fetch/i, "script"],
  [/bot|crawler|spider|preview|scanner|monitor/i, "generic-bot"],
];

/** Basic bot filtering. Bots still get redirected (so previews work) but are excluded from stats. */
export function detectBot(userAgent: string | null, headers: Headers): string | null {
  if (!userAgent) return "no-user-agent";
  for (const [re, reason] of BOT_PATTERNS) if (re.test(userAgent)) return reason;
  const purpose = headers.get("purpose") ?? headers.get("sec-purpose") ?? headers.get("x-purpose");
  if (purpose && /prefetch|preview/i.test(purpose)) return "prefetch";
  return null;
}
