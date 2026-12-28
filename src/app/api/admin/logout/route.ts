import { NextResponse } from "next/server";
import { cookieOptions, SESSION_COOKIE } from "@/lib/adminAuth";
import { appendLoginLog } from "@/lib/store";

export async function POST(req: Request) {
  const country = req.headers.get("x-vercel-ip-country") || "Local";
  const ua = req.headers.get("user-agent") || "Unknown";

  await appendLoginLog({ result: "logout", device: ua.slice(0, 60), country });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  return res;
}
