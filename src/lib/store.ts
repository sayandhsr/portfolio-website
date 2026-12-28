import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type StoreMode = "local-json" | "tmp-ephemeral";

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

const MESSAGE_RETENTION_DAYS = 30;
const EVENT_RETENTION_DAYS = 90;
const MAX_EVENTS = 5000;
const MAX_MESSAGES = 500;
const MAX_LOGINS = 200;

function getStoreLocation(): { dir: string; file: string; mode: StoreMode } {
  // Vercel serverless filesystem under process.cwd() is read-only; /tmp is writable.
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (isServerless) {
    return { dir: "/tmp", file: "/tmp/portfolio-store.json", mode: "tmp-ephemeral" };
  }
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");
  return { dir, file: path.join(dir, "portfolio-store.json"), mode: "local-json" };
}

export function getStoreMode(): StoreMode {
  return getStoreLocation().mode;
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

/**
 * Deletes only expired entries inside the file — the JSON file itself is always kept.
 * - Messages older than 30 days are automatically removed.
 * - Raw analytics events older than 90 days are automatically removed.
 */
function pruneStore(data: StoreSchema): { pruned: StoreSchema; changed: boolean } {
  const now = Date.now();
  const msgCutoff = now - MESSAGE_RETENTION_DAYS * 86_400_000;
  const eventCutoff = now - EVENT_RETENTION_DAYS * 86_400_000;

  const events = data.events
    .filter((e) => new Date(e.timestamp).getTime() >= eventCutoff)
    .slice(-MAX_EVENTS);
  const messages = data.messages
    .filter((m) => new Date(m.createdAt).getTime() >= msgCutoff)
    .slice(0, MAX_MESSAGES);
  const logins = data.logins.slice(0, MAX_LOGINS);

  const changed =
    events.length !== data.events.length ||
    messages.length !== data.messages.length ||
    logins.length !== data.logins.length;

  return { pruned: { events, messages, logins }, changed };
}

function ensureAndReadFile(): StoreSchema {
  const { dir, file } = getStoreLocation();
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(file)) {
      const empty: StoreSchema = { events: [], messages: [], logins: [] };
      fs.writeFileSync(file, JSON.stringify(empty, null, 2), "utf8");
      return empty;
    }
    const raw = normalizeStore(JSON.parse(fs.readFileSync(file, "utf8")));
    const { pruned, changed } = pruneStore(raw);
    if (changed) {
      fs.writeFileSync(file, JSON.stringify(pruned, null, 2), "utf8");
    }
    return pruned;
  } catch {
    return { events: [], messages: [], logins: [] };
  }
}

function writeFile(data: StoreSchema): boolean {
  const { dir, file } = getStoreLocation();
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const { pruned } = pruneStore(data);
    fs.writeFileSync(file, JSON.stringify(pruned, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

export function hashDailyVisitor(ip: string, ua: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.NEXTAUTH_SECRET || "local-salt";
  return crypto.createHash("sha256").update(`${day}:${ip}:${ua}:${secret}`).digest("hex").slice(0, 16);
}

export async function readStore(): Promise<StoreSchema> {
  return ensureAndReadFile();
}

export async function appendEvent(event: Omit<TrackEvent, "id">): Promise<boolean> {
  const store = ensureAndReadFile();
  store.events.push({ ...event, id: crypto.randomUUID() });
  return writeFile(store);
}

export async function appendMessage(
  msg: Omit<InboxMessage, "id" | "createdAt" | "read">
): Promise<InboxMessage | null> {
  const store = ensureAndReadFile();
  const entry: InboxMessage = {
    ...msg,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    read: false,
  };
  store.messages.unshift(entry);
  return writeFile(store) ? entry : null;
}

export async function appendLoginLog(entry: Omit<AdminLoginLog, "id" | "timestamp">): Promise<void> {
  const store = ensureAndReadFile();
  store.logins.unshift({
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  });
  writeFile(store);
}

export async function toggleMessageRead(id: string, read: boolean): Promise<boolean> {
  const store = ensureAndReadFile();
  const target = store.messages.find((m) => m.id === id);
  if (!target) return false;
  target.read = read;
  return writeFile(store);
}

export async function deleteMessage(id: string): Promise<boolean> {
  const store = ensureAndReadFile();
  const prev = store.messages.length;
  store.messages = store.messages.filter((m) => m.id !== id);
  if (store.messages.length === prev) return false;
  return writeFile(store);
}
