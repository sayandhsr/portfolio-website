import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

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

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_FILE = path.join(DATA_DIR, "portfolio-store.json");

function ensureStore(): StoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      const empty: StoreSchema = { events: [], messages: [], logins: [] };
      fs.writeFileSync(STORE_FILE, JSON.stringify(empty, null, 2), "utf8");
      return empty;
    }
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      logins: Array.isArray(parsed.logins) ? parsed.logins : [],
    };
  } catch {
    return { events: [], messages: [], logins: [] };
  }
}

function saveStore(data: StoreSchema): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    // Keep last 90 days of raw events
    const cutoff = Date.now() - 90 * 86_400_000;
    data.events = data.events.filter((e) => new Date(e.timestamp).getTime() >= cutoff);
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

export function getStoreMode(): "local-json" | "firestore" {
  return process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL
    ? "firestore"
    : "local-json";
}

export function hashDailyVisitor(ip: string, ua: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const secret = process.env.NEXTAUTH_SECRET || "local-salt";
  return crypto.createHash("sha256").update(`${day}:${ip}:${ua}:${secret}`).digest("hex").slice(0, 16);
}

export function appendEvent(event: Omit<TrackEvent, "id">): boolean {
  const store = ensureStore();
  store.events.push({ ...event, id: crypto.randomUUID() });
  return saveStore(store);
}

export function appendMessage(msg: Omit<InboxMessage, "id" | "createdAt" | "read">): InboxMessage | null {
  const store = ensureStore();
  const entry: InboxMessage = {
    ...msg,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    read: false,
  };
  store.messages.unshift(entry);
  return saveStore(store) ? entry : null;
}

export function appendLoginLog(entry: Omit<AdminLoginLog, "id" | "timestamp">): void {
  const store = ensureStore();
  store.logins.unshift({
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  });
  store.logins = store.logins.slice(0, 200);
  saveStore(store);
}

export function readStore(): StoreSchema {
  return ensureStore();
}

export function toggleMessageRead(id: string, read: boolean): boolean {
  const store = ensureStore();
  const target = store.messages.find((m) => m.id === id);
  if (!target) return false;
  target.read = read;
  return saveStore(store);
}

export function deleteMessage(id: string): boolean {
  const store = ensureStore();
  const prev = store.messages.length;
  store.messages = store.messages.filter((m) => m.id !== id);
  if (store.messages.length === prev) return false;
  return saveStore(store);
}
