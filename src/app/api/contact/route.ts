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
import { appendLoginLog, appendMessage, getStoreMode } from "@/lib/store";

const regularSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  message: z.string().trim().min(3).max(2000),
  website: z.string().max(0).optional(),
});

async function sendOptionalEmailAlert(name: string, email: string, message: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  try {
    const to = process.env.CONTACT_TO_EMAIL || "sayandhsr123@gmail.com";
    const from = process.env.RESEND_FROM_EMAIL || "Portfolio Contact <onboarding@resend.dev>";
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `New portfolio message from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
    });
  } catch {
    // Email notification failure must never block saving the message to inbox
  }
}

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

  // #404 cheat-code trigger — never saved, emailed, or counted as a message.
  if (msgText.startsWith("#")) {
    const codeLimit = checkRateLimit(`admin-code:${ip}`, 10, 3_600_000);
    if (!codeLimit.allowed) {
      return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
    }

    if (verifyAdminCode(msgText)) {
      await appendLoginLog({ result: "code_ok", device: ua.slice(0, 60), country });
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

    await appendLoginLog({ result: "code_fail", device: ua.slice(0, 60), country });
    return NextResponse.json({ error: "Invalid code." }, { status: 401 });
  }

  // Regular contact submission
  const limit = checkRateLimit(`contact:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many submissions. Please wait." }, { status: 429 });
  }

  const parsed = regularSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter your name, a valid email, and a message." },
      { status: 400 }
    );
  }

  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const saved = await appendMessage({
    name: parsed.data.name,
    email: parsed.data.email,
    message: parsed.data.message,
  });

  if (!saved) {
    return NextResponse.json({ error: "Could not save message." }, { status: 500 });
  }

  await sendOptionalEmailAlert(parsed.data.name, parsed.data.email, parsed.data.message);

  return NextResponse.json({
    ok: true,
    id: saved.id,
    storeMode: getStoreMode(),
  });
}
