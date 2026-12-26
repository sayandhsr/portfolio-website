import { z } from "zod";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  cookieOptions,
  createAdminToken,
  SESSION_COOKIE,
  TRUST_COOKIE,
  verifyAdminCode,
} from "@/lib/adminAuth";
import { appendLoginLog, appendMessage } from "@/lib/store";

const regularSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  message: z.string().trim().min(10).max(2000),
  website: z.string().max(0).optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const country = req.headers.get("x-vercel-ip-country") || "Local";
  const ua = req.headers.get("user-agent") || "Unknown";

  let raw: Record<string, unknown>;
  try {
    raw = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const msgText = typeof raw.message === "string" ? raw.message.trim() : "";

  // #404 cheat-code trigger — no password prompt, never saved/emailed/counted as a message.
  if (msgText.startsWith("#")) {
    const codeLimit = checkRateLimit(`admin-code:${ip}`, 5, 3_600_000);
    if (!codeLimit.allowed) {
      return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
    }

    if (verifyAdminCode(msgText)) {
      appendLoginLog({ result: "code_ok", device: ua.slice(0, 60), country });
      const res = NextResponse.json({
        ok: true,
        admin: true,
        trusted: true,
        redirect: "/admin",
      });
      res.cookies.set(SESSION_COOKIE, createAdminToken("session"), cookieOptions(24 * 3600));
      res.cookies.set(TRUST_COOKIE, createAdminToken("trust"), cookieOptions(30 * 86_400));
      return res;
    }

    appendLoginLog({ result: "code_fail", device: ua.slice(0, 60), country });
    return NextResponse.json({ error: "Invalid code." }, { status: 401 });
  }

  // Regular contact submission
  const limit = checkRateLimit(`contact:${ip}`, 6, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many submissions. Please wait." }, { status: 429 });
  }

  const parsed = regularSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your entries." }, { status: 400 });
  }

  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const saved = appendMessage({
    name: parsed.data.name,
    email: parsed.data.email,
    message: parsed.data.message,
  });

  if (!saved) {
    return NextResponse.json({ error: "Could not save message." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: saved.id });
}
