import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type StoreMode = "upstash" | "supabase" | "local-json" | "tmp-ephemeral";

export interface TrackEvent {
  id: string;
  event:
    | "page_view"
    | "impression"
    | "click"
    | "project_open"
    | "photo_view"
    | "contact_submit"
    | "theme_change"
    | "scroll_depth"
    | "session_time";
  target?: string;
  path: string;
  timestamp: string;
  visitorHash: string;
  device: "desktop" | "tablet" | "mobile";
  browser: string;
  country: string;
  referrer: string;
  value?: number;
}

export interface InboxMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface AdminLoginLog {
  id: string;
  timestamp: string;
  result: "code_ok" | "code_fail" | "password_ok" | "password_fail" | "logout" | "forget";
  device: string;
  country: string;
}

export interface StoreSchema {
  events: TrackEvent[];
  messages: InboxMessage[];
  logins: AdminLoginLog[];
}

const EMPTY_STORE: StoreSchema = { events: [], messages: [], logins: [] };

const UPSTASH_KEY = "sr_portfolio_store_v1";
const MAX_EVENTS = 5000;
const MAX_MESSAGES = 500;
const MAX_LOGINS = 200;

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (url && token && url.startsWith("https://")) {
    return { url: url.replace(/\/+$/, ""), token };
  }
  return null;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_KEY || "";
  if (url && key && url.startsWith("https://")) {
    return { url: url.replace(/\/+$/, ""), key };
  }
  return null;
}

function getLocalStorePath(): { dir: string; file: string; isTmp: boolean } {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (isServerless) {
    return { dir: "/tmp", file: "/tmp/portfolio-store.json", isTmp: true };
  }
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");
  return { dir, file: path.join(dir, "portfolio-store.json"), isTmp: false };
}

export function getStoreMode(): StoreMode {
  if (getUpstashConfig()) return "upstash";
  if (getSupabaseConfig()) return "supabase";
  return getLocalStorePath().isTmp ? "tmp-ephemeral" : "local-json";
}

function normalizeStore(raw: unknown): StoreSchema {
  if (!raw || typeof raw !== "object") return { events: [], messages: [], logins: [] };
  const parsed = raw as Partial<StoreSchema>;
  return {
    events: Array.isArray(parsed.events) ? parsed.events : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    logins: Array.isArray(parsed.logins) ? parsed.logins : [],
  };
}

function pruneStore(data: StoreSchema): StoreSchema {
  const cutoff = Date.now() - 90 * 86_400_000;
  return {
    events: data.events
      .filter((e) => new Date(e.timestamp).getTime() >= cutoff)
      .slice(-MAX_EVENTS),
    messages: data.messages.slice(0, MAX_MESSAGES),
    logins: data.logins.slice(0, MAX_LOGINS),
  };
}

// ---------------------------------------------------------------------------
// File fallback (.data/ locally, /tmp on Vercel when no cloud DB is wired)
// ---------------------------------------------------------------------------
function readFileStore(): StoreSchema {
  const { dir, file } = getLocalStorePath();
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(EMPTY_STORE, null, 2), "utf8");
      return { events: [], messages: [], logins: [] };
    }
    return normalizeStore(JSON.parse(fs.readFileSync(file, "utf8")));
  } catch {
    return { events: [], messages: [], logins: [] };
  }
}

function writeFileStore(data: StoreSchema): boolean {
  const { dir, file } = getLocalStorePath();
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(pruneStore(data), null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Upstash Redis / Vercel KV REST backend (zero extra packages)
// ---------------------------------------------------------------------------
async function upstashRead(cfg: { url: string; token: string }): Promise<StoreSchema | null> {
  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(UPSTASH_KEY)}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return { events: [], messages: [], logins: [] };
    return normalizeStore(JSON.parse(json.result));
  } catch {
    return null;
  }
}

async function upstashWrite(cfg: { url: string; token: string }, data: StoreSchema): Promise<boolean> {
  try {
    const payload = JSON.stringify(pruneStore(data));
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["SET", UPSTASH_KEY, payload]),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Supabase REST backend (zero extra packages; tables: portfolio_messages,
// portfolio_events, portfolio_logins)
// ---------------------------------------------------------------------------
function supabaseHeaders(key: string): Record<string, string> {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

async function supabaseRead(cfg: { url: string; key: string }): Promise<StoreSchema | null> {
  try {
    const h = supabaseHeaders(cfg.key);
    const cutoffIso = new Date(Date.now() - 90 * 86_400_000).toISOString();
    const [evRes, msgRes, logRes] = await Promise.all([
      fetch(
        `${cfg.url}/rest/v1/portfolio_events?select=*&timestamp=gte.${encodeURIComponent(cutoffIso)}&order=timestamp.asc&limit=${MAX_EVENTS}`,
        { headers: h, cache: "no-store" }
      ),
      fetch(
        `${cfg.url}/rest/v1/portfolio_messages?select=*&order=created_at.desc&limit=${MAX_MESSAGES}`,
        { headers: h, cache: "no-store" }
      ),
      fetch(
        `${cfg.url}/rest/v1/portfolio_logins?select=*&order=timestamp.desc&limit=${MAX_LOGINS}`,
        { headers: h, cache: "no-store" }
      ),
    ]);
    if (!evRes.ok || !msgRes.ok || !logRes.ok) return null;

    const eventsRaw = (await evRes.json()) as Array<{
      id: string;
      event: TrackEvent["event"];
      target?: string | null;
      path: string;
      timestamp: string;
      visitor_hash: string;
      device: TrackEvent["device"];
      browser: string;
      country: string;
      referrer: string;
      value?: number | null;
    }>;
    const msgsRaw = (await msgRes.json()) as Array<{
      id: string;
      name: string;
      email: string;
      message: string;
      created_at: string;
      read: boolean;
    }>;
    const logsRaw = (await logRes.json()) as Array<{
      id: string;
      timestamp: string;
      result: AdminLoginLog["result"];
      device: string;
      country: string;
    }>;

    return {
      events: eventsRaw.map((e) => ({
        id: e.id,
        event: e.event,
        target: e.target ?? undefined,
        path: e.path,
        timestamp: e.timestamp,
        visitorHash: e.visitor_hash,
        device: e.device,
        browser: e.browser,
        country: e.country,
        referrer: e.referrer,
        value: typeof e.value === "number" ? e.value : undefined,
      })),
      messages: msgsRaw.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        message: m.message,
        createdAt: m.created_at,
        read: Boolean(m.read),
      })),
      logins: logsRaw,
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Public async store API
// ---------------------------------------------------------------------------
export function hashDailyVisitor(ip: string, ua: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.NEXTAUTH_SECRET || "local-salt";
  return crypto.createHash("sha256").update(`${day}:${ip}:${ua}:${secret}`).digest("hex").slice(0, 16);
}

export async function readStore(): Promise<StoreSchema> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const data = await upstashRead(upstash);
    if (data) return data;
  }
  const supa = getSupabaseConfig();
  if (supa) {
    const data = await supabaseRead(supa);
    if (data) return data;
  }
  return readFileStore();
}

export async function appendEvent(event: Omit<TrackEvent, "id">): Promise<boolean> {
  const entry: TrackEvent = { ...event, id: crypto.randomUUID() };

  const upstash = getUpstashConfig();
  if (upstash) {
    const data = (await upstashRead(upstash)) ?? { events: [], messages: [], logins: [] };
    data.events.push(entry);
    return upstashWrite(upstash, data);
  }

  const supa = getSupabaseConfig();
  if (supa) {
    try {
      const res = await fetch(`${supa.url}/rest/v1/portfolio_events`, {
        method: "POST",
        headers: supabaseHeaders(supa.key),
        body: JSON.stringify({
          id: entry.id,
          event: entry.event,
          target: entry.target ?? null,
          path: entry.path,
          timestamp: entry.timestamp,
          visitor_hash: entry.visitorHash,
          device: entry.device,
          browser: entry.browser,
          country: entry.country,
          referrer: entry.referrer,
          value: typeof entry.value === "number" ? entry.value : null,
        }),
      });
      if (res.ok) return true;
    } catch {
      // fall through to file fallback
    }
  }

  const store = readFileStore();
  store.events.push(entry);
  return writeFileStore(store);
}

export async function appendMessage(
  msg: Omit<InboxMessage, "id" | "createdAt" | "read">
): Promise<InboxMessage | null> {
  const entry: InboxMessage = {
    ...msg,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    read: false,
  };

  const upstash = getUpstashConfig();
  if (upstash) {
    const data = (await upstashRead(upstash)) ?? { events: [], messages: [], logins: [] };
    data.messages.unshift(entry);
    return (await upstashWrite(upstash, data)) ? entry : null;
  }

  const supa = getSupabaseConfig();
  if (supa) {
    try {
      const res = await fetch(`${supa.url}/rest/v1/portfolio_messages`, {
        method: "POST",
        headers: supabaseHeaders(supa.key),
        body: JSON.stringify({
          id: entry.id,
          name: entry.name,
          email: entry.email,
          message: entry.message,
          created_at: entry.createdAt,
          read: entry.read,
        }),
      });
      if (res.ok) return entry;
    } catch {
      // fall through to file fallback
    }
  }

  const store = readFileStore();
  store.messages.unshift(entry);
  return writeFileStore(store) ? entry : null;
}

export async function appendLoginLog(entry: Omit<AdminLoginLog, "id" | "timestamp">): Promise<void> {
  const full: AdminLoginLog = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };

  const upstash = getUpstashConfig();
  if (upstash) {
    const data = (await upstashRead(upstash)) ?? { events: [], messages: [], logins: [] };
    data.logins.unshift(full);
    await upstashWrite(upstash, data);
    return;
  }

  const supa = getSupabaseConfig();
  if (supa) {
    try {
      const res = await fetch(`${supa.url}/rest/v1/portfolio_logins`, {
        method: "POST",
        headers: supabaseHeaders(supa.key),
        body: JSON.stringify(full),
      });
      if (res.ok) return;
    } catch {
      // fall through
    }
  }

  const store = readFileStore();
  store.logins.unshift(full);
  writeFileStore(store);
}

export async function toggleMessageRead(id: string, read: boolean): Promise<boolean> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const data = await upstashRead(upstash);
    if (!data) return false;
    const target = data.messages.find((m) => m.id === id);
    if (!target) return false;
    target.read = read;
    return upstashWrite(upstash, data);
  }

  const supa = getSupabaseConfig();
  if (supa) {
    try {
      const res = await fetch(
        `${supa.url}/rest/v1/portfolio_messages?id=eq.${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: supabaseHeaders(supa.key),
          body: JSON.stringify({ read }),
        }
      );
      if (res.ok) return true;
    } catch {
      // fall through
    }
  }

  const store = readFileStore();
  const target = store.messages.find((m) => m.id === id);
  if (!target) return false;
  target.read = read;
  return writeFileStore(store);
}

export async function deleteMessage(id: string): Promise<boolean> {
  const upstash = getUpstashConfig();
  if (upstash) {
    const data = await upstashRead(upstash);
    if (!data) return false;
    const prev = data.messages.length;
    data.messages = data.messages.filter((m) => m.id !== id);
    if (data.messages.length === prev) return false;
    return upstashWrite(upstash, data);
  }

  const supa = getSupabaseConfig();
  if (supa) {
    try {
      const res = await fetch(
        `${supa.url}/rest/v1/portfolio_messages?id=eq.${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: supabaseHeaders(supa.key),
        }
      );
      if (res.ok) return true;
    } catch {
      // fall through
    }
  }

  const store = readFileStore();
  const prev = store.messages.length;
  store.messages = store.messages.filter((m) => m.id !== id);
  if (store.messages.length === prev) return false;
  return writeFileStore(store);
}
