import { z } from "zod";
import { appendEvent, hashDailyVisitor } from "@/lib/store";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isDeviceTrusted } from "@/lib/adminAuth";

const trackSchema = z.object({
  event: z.enum([
    "page_view",
    "impression",
    "click",
    "project_open",
    "photo_view",
    "contact_submit",
    "theme_change",
    "scroll_depth",
    "session_time",
  ]),
  target: z.string().max(120).optional(),
  path: z.string().max(160).default("/"),
  value: z.number().finite().min(0).max(86400).optional(),
});

function detectDevice(ua: string): "desktop" | "tablet" | "mobile" {
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobile|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}

function detectBrowser(ua: string): string {
  if (/edg/i.test(ua)) return "Edge";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua) && !/chrome/i.test(ua)) return "Safari";
  if (/firefox/i.test(ua)) return "Firefox";
  return "Other";
}

function isBot(ua: string): boolean {
  return /bot|crawl|spider|slurp|lighthouse|headless/i.test(ua);
}

export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") || "";
  if (isBot(ua)) return new Response(null, { status: 204 });

  // Do not track admin paths or trusted admin devices
  const ip = getClientIp(req);
  const limit = checkRateLimit(`track:${ip}`, 120, 60_000);
  if (!limit.allowed) return new Response(null, { status: 429 });

  if (await isDeviceTrusted()) {
    return new Response(null, { status: 204 });
  }

  let body: unknown;
  try {
    const text = await req.text();
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  if (parsed.data.path.startsWith("/admin")) return new Response(null, { status: 204 });

  const ref = req.headers.get("referer");
  let referrer = "direct";
  if (ref) {
    try {
      const host = new URL(ref).hostname;
      if (host && host !== "localhost" && host !== "127.0.0.1") {
        referrer = host;
      }
    } catch {
      referrer = "direct";
    }
  }

  const country = req.headers.get("x-vercel-ip-country") || "Local";

  appendEvent({
    event: parsed.data.event,
    target: parsed.data.target,
    path: parsed.data.path,
    value: parsed.data.value,
    timestamp: new Date().toISOString(),
    visitorHash: hashDailyVisitor(ip, ua),
    device: detectDevice(ua),
    browser: detectBrowser(ua),
    country,
    referrer,
  });

  return new Response(null, { status: 204 });
}
