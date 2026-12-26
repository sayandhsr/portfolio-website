import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "sr_admin_session";
export const TRUST_COOKIE = "sr_admin_trust";

const SECRET = () =>
  process.env.ADMIN_SESSION_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "dev-only-change-before-production";

function sign(payload: string): string {
  const mac = crypto.createHmac("sha256", SECRET()).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

function verify(token: string | undefined): string | null {
  if (!token) return null;
  const idx = token.lastIndexOf(".");
  if (idx === -1) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp: number;
      kind: string;
    };
    if (Date.now() > parsed.exp) return null;
    return parsed.kind;
  } catch {
    return null;
  }
}

export function createAdminToken(kind: "session" | "trust"): string {
  const ttlMs = kind === "trust" ? 30 * 86_400_000 : 24 * 3_600_000;
  const payload = Buffer.from(JSON.stringify({ kind, exp: Date.now() + ttlMs })).toString("base64url");
  return sign(payload);
}

export function verifyAdminCode(input: string): boolean {
  const configured = process.env.ADMIN_CODE || "#404";
  const a = Buffer.from(input.trim());
  const b = Buffer.from(configured.trim());
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminPassword(input: string): boolean {
  const configured = process.env.ADMIN_PASSWORD;
  // In local dev without env set, refuse blank passwords so security stays explicit.
  if (!configured || configured.length < 6) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isSessionAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verify(store.get(SESSION_COOKIE)?.value) === "session";
}

export async function isDeviceTrusted(): Promise<boolean> {
  const store = await cookies();
  return verify(store.get(TRUST_COOKIE)?.value) === "trust";
}

export function cookieOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSec,
  };
}
