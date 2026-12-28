"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  ShieldOff,
  Trash2,
} from "lucide-react";

type TabId = "overview" | "pages" | "clicks" | "audience" | "messages" | "logins";
type RangeId = "today" | "7d" | "30d" | "90d" | "custom";

interface StatsResponse {
  range: string;
  storeMode: "local-json" | "tmp-ephemeral";
  kpis: {
    visitors: number;
    visitorsDelta: number | null;
    pageViews: number;
    pageViewsDelta: number | null;
    impressions: number;
    impressionsDelta: number | null;
    clicks: number;
    clicksDelta: number | null;
    ctr: number;
    ctrDelta: number | null;
    avgSessionSec: number;
    avgSessionDelta: number | null;
    messages: number;
    messagesDelta: number | null;
    unreadMessages: number;
  };
  daily: { date: string; views: number; visitors: number }[];
  pages: { path: string; views: number; avgTimeSec: number; maxScroll: number }[];
  content: {
    sections: { name: string; count: number }[];
    projects: { name: string; count: number }[];
    photos: { name: string; count: number }[];
    themes: { name: string; count: number }[];
  };
  clicks: { target: string; impressions: number; clicks: number; ctr: number | null }[];
  audience: {
    referrers: { name: string; count: number }[];
    countries: { name: string; count: number }[];
    devices: { name: string; count: number }[];
    browsers: { name: string; count: number }[];
  };
  logins: {
    id: string;
    timestamp: string;
    result: string;
    device: string;
    country: string;
  }[];
}

interface InboxMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

function formatDuration(sec: number): string {
  if (sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDelta(val: number | null, suffix = "%"): string {
  if (val === null) return "—";
  const sign = val > 0 ? "+" : "";
  return `${sign}${val}${suffix}`;
}

function escapeCsv(val: string | number | null | undefined): string {
  const s = String(val == null ? "" : val);
  return `"${s.replace(/"/g, '""')}"`;
}

function SimpleDailyChart({
  data,
}: {
  data: { date: string; views: number; visitors: number }[];
}) {
  if (data.length === 0) {
    return (
      <p className="t-small tone-muted m-0 py-8">
        No daily visit data recorded in this period yet.
      </p>
    );
  }

  const width = 760;
  const height = 220;
  const padX = 36;
  const padY = 24;
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.views, d.visitors)));

  const toX = (i: number) =>
    data.length === 1 ? width / 2 : padX + (i / (data.length - 1)) * (width - padX * 2);
  const toY = (v: number) => height - padY - (v / maxVal) * (height - padY * 2);

  const viewsPath = data
    .map((d, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(d.views).toFixed(1)}`)
    .join(" ");
  const visitorsPath = data
    .map((d, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(d.visitors).toFixed(1)}`)
    .join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto min-w-[360px]"
        role="img"
        aria-label="Daily page views and unique visitors chart"
      >
        {[0, 0.5, 1].map((step) => {
          const y = toY(maxVal * step);
          return (
            <g key={step}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.12"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="currentColor"
                opacity="0.6"
              >
                {Math.round(maxVal * step)}
              </text>
            </g>
          );
        })}

        <path d={viewsPath} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
        <path
          d={visitorsPath}
          fill="none"
          stroke="var(--link)"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {data.map((d, i) => (
          <g key={d.date}>
            <circle cx={toX(i)} cy={toY(d.views)} r="3.5" fill="var(--accent)" />
            <circle cx={toX(i)} cy={toY(d.visitors)} r="3" fill="var(--link)" />
            {(data.length <= 10 || i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 6) === 0) ? (
              <text
                x={toX(i)}
                y={height - 4}
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
                opacity="0.65"
              >
                {d.date.slice(5)}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap gap-6 pt-3 t-small tone-muted">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
          Page views
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--link)]" />
          Unique visitors
        </span>
      </div>
    </div>
  );
}

function BreakdownCard({
  title,
  items,
}: {
  title: string;
  items: { name: string; count: number }[];
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="card-base card-neutral space-y-4">
      <h3 className="t-h3 m-0">{title}</h3>
      {items.length === 0 ? (
        <p className="t-small tone-muted m-0">No entries recorded yet.</p>
      ) : (
        <ul className="space-y-3 list-none p-0 m-0">
          {items.map((item) => (
            <li key={item.name} className="space-y-1">
              <div className="flex items-center justify-between gap-4 t-small">
                <span className="truncate font-medium">{item.name}</span>
                <span className="tabular-nums tone-muted shrink-0">{item.count}</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--card-2)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AdminDashboard({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);

  const [tab, setTab] = useState<TabId>("overview");
  const [range, setRange] = useState<RangeId>("7d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [clickSearch, setClickSearch] = useState("");
  const [clickSort, setClickSort] = useState<"clicks" | "impressions" | "ctr">("clicks");
  const [msgSearch, setMsgSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!authenticated) return;
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ range });
      if (range === "custom" && customFrom && customTo) {
        qs.set("from", customFrom);
        qs.set("to", customTo);
      }

      const [statsRes, msgRes] = await Promise.all([
        fetch(`/api/admin/stats?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/messages", { cache: "no-store" }),
      ]);

      if (statsRes.status === 401 || msgRes.status === 401) {
        setAuthenticated(false);
        return;
      }

      if (!statsRes.ok || !msgRes.ok) {
        throw new Error("Failed to load analytics data.");
      }

      const statsJson = (await statsRes.json()) as StatsResponse;
      const msgJson = (await msgRes.json()) as { messages: InboxMessage[] };
      setStats(statsJson);
      setMessages(msgJson.messages);
    } catch {
      setError("Could not load dashboard data. Please try refreshing.");
    } finally {
      setLoading(false);
    }
  }, [authenticated, range, customFrom, customTo]);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    const qs = new URLSearchParams({ range });
    if (range === "custom" && customFrom && customTo) {
      qs.set("from", customFrom);
      qs.set("to", customTo);
    }

    Promise.all([
      fetch(`/api/admin/stats?${qs.toString()}`, { cache: "no-store" }),
      fetch("/api/admin/messages", { cache: "no-store" }),
    ])
      .then(async ([statsRes, msgRes]) => {
        if (cancelled) return;
        if (statsRes.status === 401 || msgRes.status === 401) {
          setAuthenticated(false);
          return;
        }
        if (!statsRes.ok || !msgRes.ok) {
          setError("Could not load dashboard data. Please try refreshing.");
          return;
        }
        const statsJson = (await statsRes.json()) as StatsResponse;
        const msgJson = (await msgRes.json()) as { messages: InboxMessage[] };
        if (cancelled) return;
        setError("");
        setStats(statsJson);
        setMessages(msgJson.messages);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not load dashboard data. Please try refreshing.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authenticated, range, customFrom, customTo]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setStats(null);
    setMessages([]);
  };

  const handleForget = async () => {
    await fetch("/api/admin/forget", { method: "POST" });
    setAuthenticated(false);
    setStats(null);
    setMessages([]);
  };

  const handleToggleRead = async (msg: InboxMessage) => {
    setError("");
    try {
      const res = await fetch("/api/admin/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: msg.id, read: !msg.read }),
      });
      if (!res.ok) {
        setError("Could not update message status. Please try refreshing.");
        return;
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, read: !m.read } : m))
      );
      void loadData();
    } catch {
      setError("Network error while updating message.");
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    try {
      const res = await fetch("/api/admin/messages", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        setError("Could not delete message. Please try refreshing.");
        return;
      }
      setConfirmDeleteId(null);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      void loadData();
    } catch {
      setError("Network error while deleting message.");
    }
  };

  const handleExportCsv = () => {
    if (!stats) return;
    let csv = "";
    if (tab === "messages") {
      csv = [
        ["Created", "Name", "Email", "Read", "Message"].join(","),
        ...messages.map((m) =>
          [
            escapeCsv(m.createdAt),
            escapeCsv(m.name),
            escapeCsv(m.email),
            escapeCsv(m.read ? "Yes" : "No"),
            escapeCsv(m.message),
          ].join(",")
        ),
      ].join("\n");
    } else if (tab === "clicks") {
      csv = [
        ["Target", "Impressions", "Clicks", "CTR %"].join(","),
        ...stats.clicks.map((c) =>
          [escapeCsv(c.target), c.impressions, c.clicks, escapeCsv(c.ctr ?? "")].join(",")
        ),
      ].join("\n");
    } else if (tab === "logins") {
      csv = [
        ["Timestamp", "Result", "Device", "Country"].join(","),
        ...stats.logins.map((l) =>
          [escapeCsv(l.timestamp), escapeCsv(l.result), escapeCsv(l.device), escapeCsv(l.country)].join(",")
        ),
      ].join("\n");
    } else {
      csv = [
        ["Date", "Views", "Unique visitors"].join(","),
        ...stats.daily.map((d) => [escapeCsv(d.date), d.views, d.visitors].join(",")),
      ].join("\n");
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `portfolio-${tab}-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredClicks = useMemo(() => {
    if (!stats) return [];
    const q = clickSearch.trim().toLowerCase();
    return stats.clicks
      .filter((c) => !q || c.target.toLowerCase().includes(q))
      .sort((a, b) => {
        if (clickSort === "impressions") return b.impressions - a.impressions;
        if (clickSort === "ctr") return (b.ctr ?? -1) - (a.ctr ?? -1);
        return b.clicks - a.clicks;
      });
  }, [stats, clickSearch, clickSort]);

  const filteredMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    return messages.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
    );
  }, [messages, msgSearch]);

  if (!authenticated) {
    return (
      <section className="site-container min-h-[100vh] flex items-center justify-center py-28">
        <div className="w-full max-w-[440px] card-base card-neutral space-y-5 text-center">
          <span className="mx-auto h-12 w-12 rounded-full bg-[var(--card-soft)] text-[var(--link)] inline-flex items-center justify-center">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h1 className="t-h3 m-0">Access restricted</h1>
            <p className="t-small tone-muted m-0">
              This dashboard is locked. Unlock it using the contact form code and send.
            </p>
          </div>
          <div>
            <Link href="/#contact" className="btn-primary">
              Go to contact form
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const unreadCount = stats?.kpis.unreadMessages ?? messages.filter((m) => !m.read).length;

  const tabs: { id: TabId; label: string; badge?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "pages", label: "Pages and content" },
    { id: "clicks", label: "Clicks" },
    { id: "audience", label: "Audience" },
    { id: "messages", label: "Messages", badge: unreadCount },
    { id: "logins", label: "Logins" },
  ];

  return (
    <section className="site-container pt-[96px] pb-20 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="t-h2 m-0">Admin dashboard</h1>
          <p className="t-small tone-muted m-0">
            {stats?.storeMode === "tmp-ephemeral"
              ? "File storage (/tmp/portfolio-store.json) — messages auto-delete after 30 days (the file is kept)."
              : "File storage (.data/portfolio-store.json) — messages auto-delete after 30 days (the file is kept)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void loadData()} className="btn-secondary">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-secondary" disabled={!stats}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button type="button" onClick={() => void handleForget()} className="btn-secondary">
            <ShieldOff className="h-4 w-4" aria-hidden="true" />
            <span>Forget this device</span>
          </button>
          <button type="button" onClick={() => void handleLogout()} className="btn-primary">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>

      {/* Tabs + Date Range */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Dashboard sections">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-[0.9375rem] font-medium border-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--card)] text-[var(--text)] hover:bg-[var(--card-2)]"
                }`}
              >
                <span>{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span
                    className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-[0.75rem] font-semibold"
                    style={{
                      backgroundColor: active ? "var(--on-accent)" : "var(--accent)",
                      color: active ? "var(--accent)" : "var(--on-accent)",
                    }}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["today", "7d", "30d", "90d", "custom"] as RangeId[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`min-h-[40px] px-3 rounded-full text-[0.875rem] font-medium border-0 cursor-pointer ${
                range === r
                  ? "bg-[var(--inverse)] text-[var(--on-inverse)]"
                  : "bg-[var(--card)] text-[var(--text)] hover:bg-[var(--card-2)]"
              }`}
            >
              {r === "today" ? "Today" : r === "custom" ? "Custom" : r}
            </button>
          ))}
        </div>
      </div>

      {range === "custom" ? (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            aria-label="From date"
            className="h-[44px] rounded-[12px] px-3 bg-[var(--card)] text-[var(--text)] border-0"
          />
          <span className="t-small tone-muted">to</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            aria-label="To date"
            className="h-[44px] rounded-[12px] px-3 bg-[var(--card)] text-[var(--text)] border-0"
          />
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="t-small rounded-[14px] px-4 py-3 m-0"
          style={{ color: "var(--error-text)", backgroundColor: "var(--error-bg)" }}
        >
          {error}
        </p>
      ) : null}

      {/* Overview */}
      {tab === "overview" && stats ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4">
            {[
              { label: "Visitors", val: stats.kpis.visitors, delta: formatDelta(stats.kpis.visitorsDelta) },
              { label: "Views", val: stats.kpis.pageViews, delta: formatDelta(stats.kpis.pageViewsDelta) },
              { label: "Impressions", val: stats.kpis.impressions, delta: formatDelta(stats.kpis.impressionsDelta) },
              { label: "Clicks", val: stats.kpis.clicks, delta: formatDelta(stats.kpis.clicksDelta) },
              { label: "CTR", val: `${stats.kpis.ctr}%`, delta: formatDelta(stats.kpis.ctrDelta, " pp") },
              { label: "Avg. time", val: formatDuration(stats.kpis.avgSessionSec), delta: formatDelta(stats.kpis.avgSessionDelta) },
              { label: "Messages", val: stats.kpis.messages, delta: formatDelta(stats.kpis.messagesDelta) },
            ].map((kpi) => (
              <div key={kpi.label} className="card-base card-neutral p-5 flex flex-col justify-between gap-3">
                <span className="t-small tone-muted">{kpi.label}</span>
                <div>
                  <p className="text-[1.75rem] font-semibold tracking-[-0.02em] m-0 tabular-nums">
                    {kpi.val}
                  </p>
                  <p className="t-small tone-muted m-0 tabular-nums">{kpi.delta} vs prev</p>
                </div>
              </div>
            ))}
          </div>

          <div className="card-base card-neutral space-y-4">
            <h2 className="t-h3 m-0">Daily traffic</h2>
            <SimpleDailyChart data={stats.daily} />
          </div>
        </div>
      ) : null}

      {/* Pages and content */}
      {tab === "pages" && stats ? (
        <div className="space-y-6">
          <div className="card-base card-neutral space-y-4 overflow-x-auto">
            <h2 className="t-h3 m-0">Pages</h2>
            {stats.pages.length === 0 ? (
              <p className="t-small tone-muted m-0">No page views recorded yet.</p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[480px]">
                <thead>
                  <tr className="t-small tone-muted">
                    <th className="py-2 pr-4 font-medium">Path</th>
                    <th className="py-2 px-4 font-medium text-right">Views</th>
                    <th className="py-2 px-4 font-medium text-right">Avg. time</th>
                    <th className="py-2 pl-4 font-medium text-right">Max scroll</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.pages.map((p) => (
                    <tr key={p.path} className="t-body">
                      <td className="py-2.5 pr-4 font-medium">{p.path}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{p.views}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{formatDuration(p.avgTimeSec)}</td>
                      <td className="py-2.5 pl-4 text-right tabular-nums">{p.maxScroll}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <BreakdownCard title="Section impressions" items={stats.content.sections} />
            <BreakdownCard title="Project opens" items={stats.content.projects} />
            <BreakdownCard title="Photo views" items={stats.content.photos} />
            <BreakdownCard title="Theme switches" items={stats.content.themes} />
          </div>
        </div>
      ) : null}

      {/* Clicks */}
      {tab === "clicks" && stats ? (
        <div className="card-base card-neutral space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="t-h3 m-0">Clicks and CTR</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 tone-muted" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Filter target…"
                  value={clickSearch}
                  onChange={(e) => setClickSearch(e.target.value)}
                  className="h-[44px] rounded-[12px] pl-9 pr-3 bg-[var(--bg)] text-[var(--text)] border-0 text-[0.9375rem]"
                />
              </div>
              <select
                value={clickSort}
                onChange={(e) => setClickSort(e.target.value as "clicks" | "impressions" | "ctr")}
                aria-label="Sort clicks"
                className="h-[44px] rounded-[12px] px-3 bg-[var(--bg)] text-[var(--text)] border-0 text-[0.9375rem]"
              >
                <option value="clicks">Sort by clicks</option>
                <option value="impressions">Sort by impressions</option>
                <option value="ctr">Sort by CTR</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            {filteredClicks.length === 0 ? (
              <p className="t-small tone-muted m-0">No click data matching this filter.</p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[480px]">
                <thead>
                  <tr className="t-small tone-muted">
                    <th className="py-2 pr-4 font-medium">Target</th>
                    <th className="py-2 px-4 font-medium text-right">Impressions</th>
                    <th className="py-2 px-4 font-medium text-right">Clicks</th>
                    <th className="py-2 pl-4 font-medium text-right">CTR</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClicks.map((c) => (
                    <tr key={c.target} className="t-body">
                      <td className="py-2.5 pr-4 font-medium break-all">{c.target}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{c.impressions}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{c.clicks}</td>
                      <td className="py-2.5 pl-4 text-right tabular-nums">
                        {c.ctr === null ? "—" : `${c.ctr}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : null}

      {/* Audience */}
      {tab === "audience" && stats ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <BreakdownCard title="Referrers" items={stats.audience.referrers} />
          <BreakdownCard title="Countries" items={stats.audience.countries} />
          <BreakdownCard title="Devices" items={stats.audience.devices} />
          <BreakdownCard title="Browsers" items={stats.audience.browsers} />
        </div>
      ) : null}

      {/* Messages */}
      {tab === "messages" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="t-h3 m-0">Inbox ({messages.length})</h2>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 tone-muted" aria-hidden="true" />
              <input
                type="search"
                placeholder="Search messages…"
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                className="h-[44px] rounded-[12px] pl-9 pr-3 bg-[var(--card)] text-[var(--text)] border-0 text-[0.9375rem]"
              />
            </div>
          </div>

          {filteredMessages.length === 0 ? (
            <div className="card-base card-neutral">
              <p className="t-body tone-muted m-0">No messages in the inbox yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMessages.map((msg) => (
                <article
                  key={msg.id}
                  className={`card-base ${msg.read ? "card-neutral" : "card-soft"} space-y-4`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="t-h3 m-0">{msg.name}</h3>
                        {!msg.read ? <span className="pill-tag">Unread</span> : null}
                      </div>
                      <a
                        href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: Portfolio message from ${msg.name}`)}`}
                        className="t-small tone-muted hover:text-[var(--link)] underline underline-offset-4 break-all"
                      >
                        {msg.email}
                      </a>
                    </div>
                    <span className="t-small tone-muted tabular-nums">
                      {new Date(msg.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </span>
                  </div>

                  <p className="t-body m-0 whitespace-pre-wrap">{msg.message}</p>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: Portfolio message from ${msg.name}`)}`}
                      className="btn-primary"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      <span>Reply</span>
                    </a>
                    <a
                      href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(msg.email)}&su=${encodeURIComponent(`Re: Portfolio message from ${msg.name}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      <span>Reply in Gmail</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleToggleRead(msg)}
                      className="btn-secondary"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{msg.read ? "Mark unread" : "Mark read"}</span>
                    </button>

                    {confirmDeleteId === msg.id ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDelete(msg.id)}
                          className="btn-primary"
                        >
                          <span>Confirm delete</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="btn-secondary"
                        >
                          <span>Cancel</span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(msg.id)}
                        className="btn-secondary"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Logins */}
      {tab === "logins" && stats ? (
        <div className="card-base card-neutral space-y-4 overflow-x-auto">
          <h2 className="t-h3 m-0">Admin sign-in activity</h2>
          {stats.logins.length === 0 ? (
            <p className="t-small tone-muted m-0">No sign-in attempts recorded yet.</p>
          ) : (
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="t-small tone-muted">
                  <th className="py-2 pr-4 font-medium">Time (IST)</th>
                  <th className="py-2 px-4 font-medium">Result</th>
                  <th className="py-2 px-4 font-medium">Country</th>
                  <th className="py-2 pl-4 font-medium">Device</th>
                </tr>
              </thead>
              <tbody>
                {stats.logins.map((l) => (
                  <tr key={l.id} className="t-small">
                    <td className="py-2.5 pr-4 tabular-nums whitespace-nowrap">
                      {new Date(l.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </td>
                    <td className="py-2.5 px-4 font-medium">{l.result}</td>
                    <td className="py-2.5 px-4">{l.country}</td>
                    <td className="py-2.5 pl-4 tone-muted truncate max-w-[260px]">{l.device}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : null}

      {loading && !stats ? (
        <p className="t-body tone-muted">Loading analytics…</p>
      ) : null}
    </section>
  );
}
