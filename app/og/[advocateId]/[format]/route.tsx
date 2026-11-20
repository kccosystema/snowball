import { ImageResponse } from "next/og";
import { loadFonts, ShareGraphic } from "@/lib/share-image";
import { getAdvocateById, getEventById } from "@/lib/store";
import { IMAGE_FORMATS, type ImageFormat } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ advocateId: string; format: string }> }) {
  const { advocateId, format: rawFormat } = await params;
  const format = rawFormat.replace(/\.png$/, "") as ImageFormat;
  const adv = getAdvocateById(advocateId);
  const event = adv ? getEventById(adv.eventId) : null;
  if (!adv || !event || !(format in IMAGE_FORMATS)) return new Response("Not found", { status: 404 });

  const { width, height } = IMAGE_FORMATS[format];
  const download = new URL(req.url).searchParams.has("download");
  const res = new ImageResponse(<ShareGraphic event={event} adv={adv} format={format} />, {
    width,
    height,
    fonts: await loadFonts(),
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=3600",
      ...(download ? { "Content-Disposition": `attachment; filename="${event.slug}-${adv.slug}-${format}.png"` } : {}),
    },
  });
  return res;
}
