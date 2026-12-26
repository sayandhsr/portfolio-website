import { NextResponse } from "next/server";
import { isSessionAuthenticated } from "@/lib/adminAuth";
import { getStoreMode, readStore, type TrackEvent } from "@/lib/store";

function computeRange(url: URL): { startMs: number; endMs: number; label: string } {
  const range = url.searchParams.get("range") || "7d";
  const now = Date.now();
  const dayMs = 86_400_000;

  if (range === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return { startMs: start.getTime(), endMs: now, label: "today" };
  }
  if (range === "30d") return { startMs: now - 30 * dayMs, endMs: now, label: "30d" };
  if (range === "90d") return { startMs: now - 90 * dayMs, endMs: now, label: "90d" };
  if (range === "custom") {
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const startMs = from ? new Date(`${from}T00:00:00Z`).getTime() : now - 7 * dayMs;
    const endMs = to ? new Date(`${to}T23:59:59Z`).getTime() : now;
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && startMs <= endMs) {
      return { startMs, endMs, label: "custom" };
    }
  }
  return { startMs: now - 7 * dayMs, endMs: now, label: "7d" };
}

function pctDelta(current: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((current - prev) / prev) * 100);
}

function tally(items: string[]): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const raw of items) {
    const key = raw || "Unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function avgSession(events: TrackEvent[]): number {
  const durations = events
    .filter((e) => e.event === "session_time" && typeof e.value === "number")
    .map((e) => e.value as number);
  if (durations.length === 0) return 0;
  return Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
}

export async function GET(req: Request) {
  if (!(await isSessionAuthenticated())) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const url = new URL(req.url);
  const { startMs, endMs, label } = computeRange(url);
  const spanMs = Math.max(86_400_000, endMs - startMs);
  const prevStartMs = startMs - spanMs;

  const store = readStore();
  const inRange = store.events.filter((e) => {
    const t = new Date(e.timestamp).getTime();
    return t >= startMs && t <= endMs;
  });
  const inPrev = store.events.filter((e) => {
    const t = new Date(e.timestamp).getTime();
    return t >= prevStartMs && t < startMs;
  });

  const curViews = inRange.filter((e) => e.event === "page_view");
  const prevViews = inPrev.filter((e) => e.event === "page_view");
  const curVisitors = new Set(curViews.map((e) => e.visitorHash)).size;
  const prevVisitors = new Set(prevViews.map((e) => e.visitorHash)).size;
  const curImpr = inRange.filter((e) => e.event === "impression");
  const prevImpr = inPrev.filter((e) => e.event === "impression");
  const curClicks = inRange.filter((e) => e.event === "click");
  const prevClicks = inPrev.filter((e) => e.event === "click");

  const curMessages = store.messages.filter((m) => {
    const t = new Date(m.createdAt).getTime();
    return t >= startMs && t <= endMs;
  });
  const prevMessages = store.messages.filter((m) => {
    const t = new Date(m.createdAt).getTime();
    return t >= prevStartMs && t < startMs;
  });
  const unreadMessages = store.messages.filter((m) => !m.read).length;

  const ctr = curImpr.length > 0 ? Math.round((curClicks.length / curImpr.length) * 1000) / 10 : 0;
  const prevCtr =
    prevImpr.length > 0 ? Math.round((prevClicks.length / prevImpr.length) * 1000) / 10 : 0;

  // Daily series
  const dailyMap = new Map<string, { views: number; visitors: Set<string> }>();
  for (const e of curViews) {
    const day = e.timestamp.slice(0, 10);
    const slot = dailyMap.get(day) ?? { views: 0, visitors: new Set<string>() };
    slot.views += 1;
    slot.visitors.add(e.visitorHash);
    dailyMap.set(day, slot);
  }
  const daily = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, slot]) => ({
      date,
      views: slot.views,
      visitors: slot.visitors.size,
    }));

  // Pages & scroll depth
  const pageMap = new Map<
    string,
    { views: number; times: number[]; maxScroll: number }
  >();
  for (const e of inRange) {
    const slot = pageMap.get(e.path) ?? { views: 0, times: [], maxScroll: 0 };
    if (e.event === "page_view") slot.views += 1;
    if (e.event === "session_time" && typeof e.value === "number") slot.times.push(e.value);
    if (e.event === "scroll_depth" && typeof e.value === "number") {
      slot.maxScroll = Math.max(slot.maxScroll, e.value);
    }
    pageMap.set(e.path, slot);
  }
  const pages = Array.from(pageMap.entries())
    .map(([path, s]) => ({
      path,
      views: s.views,
      avgTimeSec:
        s.times.length > 0
          ? Math.round(s.times.reduce((a, b) => a + b, 0) / s.times.length)
          : 0,
      maxScroll: s.maxScroll,
    }))
    .sort((a, b) => b.views - a.views);

  // Content impressions & opens
  const sectionImpressions = tally(
    curImpr.filter((e) => e.target?.startsWith("section:")).map((e) => e.target || "")
  );
  const projectOpens = tally(
    inRange.filter((e) => e.event === "project_open").map((e) => e.target || "")
  );
  const photoViews = tally(
    inRange.filter((e) => e.event === "photo_view").map((e) => e.target || "")
  );
  const themeChanges = tally(
    inRange.filter((e) => e.event === "theme_change").map((e) => e.target || "")
  );

  // Clicks + impressions + CTR per target
  const targetStats = new Map<string, { impressions: number; clicks: number }>();
  for (const e of curImpr) {
    const key = e.target || "unknown";
    const s = targetStats.get(key) ?? { impressions: 0, clicks: 0 };
    s.impressions += 1;
    targetStats.set(key, s);
  }
  for (const e of curClicks) {
    const key = e.target || "unknown";
    const s = targetStats.get(key) ?? { impressions: 0, clicks: 0 };
    s.clicks += 1;
    targetStats.set(key, s);
  }
  const clicks = Array.from(targetStats.entries())
    .map(([target, s]) => ({
      target,
      impressions: s.impressions,
      clicks: s.clicks,
      ctr: s.impressions > 0 ? Math.round((s.clicks / s.impressions) * 1000) / 10 : null,
    }))
    .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);

  // Audience breakdown from page_view events
  const audienceSource = curViews.length > 0 ? curViews : inRange;
  const audience = {
    referrers: tally(audienceSource.map((e) => e.referrer)),
    countries: tally(audienceSource.map((e) => e.country)),
    devices: tally(audienceSource.map((e) => e.device)),
    browsers: tally(audienceSource.map((e) => e.browser)),
  };

  return NextResponse.json({
    range: label,
    storeMode: getStoreMode(),
    kpis: {
      visitors: curVisitors,
      visitorsDelta: pctDelta(curVisitors, prevVisitors),
      pageViews: curViews.length,
      pageViewsDelta: pctDelta(curViews.length, prevViews.length),
      impressions: curImpr.length,
      impressionsDelta: pctDelta(curImpr.length, prevImpr.length),
      clicks: curClicks.length,
      clicksDelta: pctDelta(curClicks.length, prevClicks.length),
      ctr,
      ctrDelta: prevCtr > 0 ? Math.round((ctr - prevCtr) * 10) / 10 : null,
      avgSessionSec: avgSession(inRange),
      avgSessionDelta: pctDelta(avgSession(inRange), avgSession(inPrev)),
      messages: curMessages.length,
      messagesDelta: pctDelta(curMessages.length, prevMessages.length),
      unreadMessages,
    },
    daily,
    pages,
    content: {
      sections: sectionImpressions,
      projects: projectOpens,
      photos: photoViews,
      themes: themeChanges,
    },
    clicks,
    audience,
    logins: store.logins,
  });
}
