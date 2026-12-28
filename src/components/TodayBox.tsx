"use client";

import React, { useEffect, useState } from "react";
import { resolveTodayBox, type DayThemeKey, type ResolvedToday } from "@/content/special-days";
import { useTheme } from "./ThemeProvider";
import { LiquidHourglass } from "./LiquidHourglass";

/**
 * Minimalist geometric SVG artwork unique to every festival and season theme.
 * Sits quietly in the right/top-right area behind text with low opacity so contrast stays ≥ 4.5:1.
 */
function DayMotif({ theme, animate }: { theme: DayThemeKey; animate: boolean }) {
  const animClass = animate ? "animate-pulse" : "";

  switch (theme) {
    case "christmas":
    case "winter":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-25 ${animClass}`} aria-hidden="true">
          <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none">
            <line x1="60" y1="16" x2="60" y2="104" />
            <line x1="22" y1="38" x2="98" y2="82" />
            <line x1="98" y1="38" x2="22" y2="82" />
            <path d="M50 28 L60 18 L70 28" />
            <path d="M50 92 L60 102 L70 92" />
            <path d="M30 48 L24 39 L34 36" />
            <path d="M90 72 L96 81 L86 84" />
            <path d="M86 36 L96 39 L90 48" />
            <path d="M34 84 L24 81 L30 72" />
          </g>
          <circle cx="60" cy="60" r="6" fill="currentColor" />
        </svg>
      );

    case "onam":
      // Minimalist geometric pookkalam floral ring
      return (
        <svg viewBox="0 0 120 120" className={`w-32 h-32 opacity-25 ${animClass}`} aria-hidden="true">
          <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="60"
              cy="32"
              rx="8"
              ry="16"
              fill="currentColor"
              fillOpacity="0.55"
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
          <circle cx="60" cy="60" r="14" fill="currentColor" />
        </svg>
      );

    case "vishu":
    case "summer":
      return (
        <svg viewBox="0 0 120 120" className={`w-32 h-32 opacity-25 ${animClass}`} aria-hidden="true">
          <circle cx="60" cy="60" r="22" fill="currentColor" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="60"
              y1="14"
              x2="60"
              y2="28"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
        </svg>
      );

    case "diwali":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-25 ${animClass}`} aria-hidden="true">
          <path d="M60 18 C74 36 74 52 60 64 C46 52 46 36 60 18 Z" fill="currentColor" />
          <path d="M22 72 Q60 108 98 72 Z" fill="currentColor" fillOpacity="0.65" />
          <path d="M28 72 Q60 62 92 72" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      );

    case "eid":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-25 ${animClass}`} aria-hidden="true">
          <path
            d="M72 22 A36 36 0 1 0 94 84 A28 28 0 1 1 72 22 Z"
            fill="currentColor"
          />
          <polygon points="84,32 87,40 96,40 89,45 92,53 84,48 76,53 79,45 72,40 81,40" fill="currentColor" />
        </svg>
      );

    case "easter":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-25 ${animClass}`} aria-hidden="true">
          <path
            d="M60 18 C80 18 92 48 92 70 C92 92 78 104 60 104 C42 104 28 92 28 70 C28 48 40 18 60 18 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path d="M31 64 Q60 52 89 64" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d="M32 80 Q60 92 88 80" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      );

    case "good-friday":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-20 ${animClass}`} aria-hidden="true">
          <line x1="60" y1="18" x2="60" y2="104" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <line x1="34" y1="44" x2="86" y2="44" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );

    case "monsoon":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-25 ${animClass}`} aria-hidden="true">
          <path d="M26 52 H88 A16 16 0 0 0 84 22 A24 24 0 0 0 40 24 A15 15 0 0 0 26 52 Z" fill="currentColor" fillOpacity="0.65" />
          {[36, 56, 76].map((x) => (
            <line key={x} x1={x} y1="64" x2={x - 10} y2="96" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          ))}
        </svg>
      );

    case "spring":
    case "botanical":
    case "autumn":
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-25 ${animClass}`} aria-hidden="true">
          <path
            d="M28 92 C28 46 58 22 96 22 C96 60 72 92 28 92 Z"
            fill="currentColor"
            fillOpacity="0.6"
          />
          <path d="M28 92 Q62 56 96 22" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      );

    case "holi":
    case "new-year":
      return (
        <svg viewBox="0 0 120 120" className={`w-32 h-32 opacity-25 ${animClass}`} aria-hidden="true">
          <circle cx="42" cy="40" r="14" fill="currentColor" />
          <circle cx="78" cy="36" r="10" fill="currentColor" fillOpacity="0.6" />
          <circle cx="64" cy="70" r="18" fill="currentColor" fillOpacity="0.45" />
          <circle cx="92" cy="76" r="8" fill="currentColor" />
          <circle cx="30" cy="78" r="7" fill="currentColor" fillOpacity="0.7" />
        </svg>
      );

    case "patriotic":
    case "science":
    default:
      return (
        <svg viewBox="0 0 120 120" className={`w-28 h-28 opacity-22 ${animClass}`} aria-hidden="true">
          <circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" strokeWidth="2.5" />
          <ellipse cx="60" cy="60" rx="38" ry="15" fill="none" stroke="currentColor" strokeWidth="2" transform="rotate(35 60 60)" />
          <ellipse cx="60" cy="60" rx="38" ry="15" fill="none" stroke="currentColor" strokeWidth="2" transform="rotate(-35 60 60)" />
          <circle cx="60" cy="60" r="7" fill="currentColor" />
        </svg>
      );
  }
}

/**
 * Square Today Box rendered client-side after mount with a fixed-size skeleton
 * (zero hydration mismatch, zero layout shift). Updates every minute in Asia/Kolkata.
 * Adapts background, accent, text, and geometric artwork to every festival and season.
 * Supports dev-only `?date=YYYY-MM-DD` override for previewing any date/theme.
 */
export function TodayBox() {
  const { theme: siteTheme } = useTheme();
  const [today, setToday] = useState<ResolvedToday | null>(null);
  const [animateMotif, setAnimateMotif] = useState(false);

  useEffect(() => {
    const getOverride = (): string | null => {
      if (process.env.NODE_ENV === "production") return null;
      const params = new URLSearchParams(window.location.search);
      return params.get("date");
    };

    const update = (initMotif = false) => {
      const override = getOverride();
      const resolved = resolveTodayBox(new Date(), override);
      setToday(resolved);
      if (initMotif) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced) {
          setAnimateMotif(true);
          stopTimer = window.setTimeout(() => setAnimateMotif(false), 6000);
        }
      }
    };

    let stopTimer: number | undefined;
    const initTimer = window.setTimeout(() => update(true), 0);
    const interval = window.setInterval(() => update(false), 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
      if (stopTimer) window.clearTimeout(stopTimer);
    };
  }, []);

  if (!today) {
    return (
      <div
        aria-label="Today in Bengaluru"
        className="w-full h-full min-h-[212px] sm:min-h-[232px] xl:min-h-[256px] rounded-[20px] md:rounded-[24px] bg-[var(--card)] p-5 xl:p-6 flex flex-col justify-between"
      >
        <div className="h-4 w-28 rounded-full bg-[var(--card-2)]" />
        <div className="space-y-2">
          <div className="h-7 w-40 rounded-lg bg-[var(--card-2)]" />
          <div className="h-4 w-full rounded bg-[var(--card-2)]" />
        </div>
      </div>
    );
  }

  const p = today.palette;
  const bg = siteTheme === "dark" ? p.darkBg : p.lightBg;
  const fg = siteTheme === "dark" ? p.darkText : p.lightText;
  const muted = siteTheme === "dark" ? p.darkMuted : p.lightMuted;
  const accent = siteTheme === "dark" ? p.darkAccent : p.lightAccent;

  return (
    <aside
      aria-label="Today in Bengaluru"
      data-day-theme={today.theme}
      className="relative w-full h-full min-h-[212px] sm:min-h-[232px] xl:min-h-[256px] rounded-[20px] md:rounded-[24px] p-5 xl:p-6 flex items-stretch justify-between gap-4 overflow-hidden transition-colors duration-300"
      style={{ backgroundColor: bg, color: fg }}
    >
      {/* Bespoke seasonal/festival vector motif (subtle behind left side, clear of hourglass) */}
      <div
        aria-hidden="true"
        className="absolute -left-2 -bottom-2 pointer-events-none select-none opacity-45"
        style={{ color: accent }}
      >
        <DayMotif theme={today.theme} animate={animateMotif} />
      </div>

      {/* Left column: badge, date, live time, title, line */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <span
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.75rem] font-semibold tracking-[0.01em]"
            style={{
              backgroundColor: siteTheme === "dark" ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.06)",
              color: accent,
            }}
          >
            {today.badge}
          </span>
          <p
            className="text-[1.125rem] xl:text-[1.25rem] font-semibold tabular-nums whitespace-nowrap m-0 pt-1.5"
            style={{ color: fg }}
          >
            {today.timeLabel}
          </p>
          <p className="t-small font-medium m-0" style={{ color: muted }}>
            {today.dateLabel}
          </p>
          <p className="t-small m-0" style={{ color: muted }}>
            Bengaluru time
          </p>
        </div>

        <div className="space-y-1">
          <p className="t-h3 m-0" style={{ color: fg }}>
            {today.title}
          </p>
          <p className="t-small m-0" style={{ color: muted }}>
            {today.line}
          </p>
        </div>
      </div>

      {/* Right column: tall gyro-reactive liquid hourglass */}
      <div className="relative z-10 flex items-center justify-center shrink-0">
        <LiquidHourglass
          timeLabel={today.timeLabel}
          accent={accent}
          ink={fg}
          muted={muted}
          isDark={siteTheme === "dark"}
        />
      </div>
    </aside>
  );
}
