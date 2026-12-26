"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

type TrackKind =
  | "page_view"
  | "impression"
  | "click"
  | "project_open"
  | "photo_view"
  | "contact_submit"
  | "theme_change"
  | "scroll_depth"
  | "session_time";

function sendBeaconEvent(
  event: TrackKind,
  path: string,
  target?: string,
  value?: number
) {
  if (typeof window === "undefined" || path.startsWith("/admin")) return;
  try {
    const payload = JSON.stringify({ event, path, target, value });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
    } else {
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Analytics must never interrupt UX
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname() || "/";
  const startTimeRef = useRef<number>(0);
  const sentScrollRef = useRef<Set<number>>(new Set());
  const seenImpressionsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;

    startTimeRef.current = Date.now();
    sentScrollRef.current = new Set();
    seenImpressionsRef.current = new Set();

    sendBeaconEvent("page_view", pathname);
    if (pathname.startsWith("/work/")) {
      const slug = pathname.replace("/work/", "").split("/")[0];
      if (slug) sendBeaconEvent("project_open", pathname, slug);
    }

    // Track scroll depth milestones (25/50/75/100)
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const pct = Math.min(100, Math.round((window.scrollY / scrollable) * 100));
      for (const milestone of [25, 50, 75, 100]) {
        if (pct >= milestone && !sentScrollRef.current.has(milestone)) {
          sentScrollRef.current.add(milestone);
          sendBeaconEvent("scroll_depth", pathname, `${milestone}%`, milestone);
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // Track clicks on tagged controls, links, and buttons
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const el = target.closest<HTMLElement>("[data-track], a, button");
      if (!el) return;
      const explicit = el.getAttribute("data-track");
      if (explicit) {
        if (explicit.startsWith("photo-")) {
          sendBeaconEvent("photo_view", pathname, explicit);
        }
        sendBeaconEvent("click", pathname, explicit);
        return;
      }
      const label =
        el.getAttribute("aria-label") ||
        el.textContent?.trim().replace(/\s+/g, " ").slice(0, 60) ||
        el.getAttribute("href") ||
        el.tagName.toLowerCase();
      if (label) {
        sendBeaconEvent("click", pathname, label.slice(0, 100));
      }
    };
    document.addEventListener("click", onClick, true);

    // Track theme changes
    const onTheme = () => {
      const next = document.documentElement.getAttribute("data-theme") || "light";
      sendBeaconEvent("theme_change", pathname, next);
    };
    window.addEventListener("sayandh-theme-v3-change", onTheme);

    // Observe impressions (50% visible for 1s, once per visit)
    const timers = new Map<Element, number>();
    let obs: IntersectionObserver | null = null;

    if (typeof IntersectionObserver !== "undefined") {
      obs = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const el = entry.target;
            const id =
              el.getAttribute("data-track") ||
              (el.id ? `section:${el.id}` : null) ||
              el.querySelector("h3")?.textContent?.trim().slice(0, 60) ||
              el.getAttribute("aria-label") ||
              "";
            if (!id || seenImpressionsRef.current.has(id)) continue;

            if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
              if (!timers.has(el)) {
                const timer = window.setTimeout(() => {
                  if (!seenImpressionsRef.current.has(id)) {
                    seenImpressionsRef.current.add(id);
                    sendBeaconEvent("impression", pathname, id);
                  }
                  timers.delete(el);
                }, 1000);
                timers.set(el, timer);
              }
            } else {
              const pending = timers.get(el);
              if (pending) {
                window.clearTimeout(pending);
                timers.delete(el);
              }
            }
          }
        },
        { threshold: [0, 0.5] }
      );

      const candidates = document.querySelectorAll(
        "section[id], .project-card, [data-track^='photo-']"
      );
      candidates.forEach((node) => obs?.observe(node));
    }

    // Track session time on exit
    let sentTime = false;
    const flushTime = () => {
      if (sentTime || !startTimeRef.current) return;
      const secs = Math.round((Date.now() - startTimeRef.current) / 1000);
      if (secs > 0 && secs < 86400) {
        sentTime = true;
        sendBeaconEvent("session_time", pathname, "duration", secs);
      }
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flushTime();
    };
    window.addEventListener("pagehide", flushTime);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("sayandh-theme-v3-change", onTheme);
      window.removeEventListener("pagehide", flushTime);
      document.removeEventListener("visibilitychange", onVis);
      timers.forEach((id) => window.clearTimeout(id));
      obs?.disconnect();
    };
  }, [pathname]);

  return null;
}
