"use client";

import React, { useEffect, useId, useRef } from "react";

interface LiquidHourglassProps {
  /** Current Asia/Kolkata time string formatted HH:MM:SS */
  timeLabel: string;
  /** Accent color from the active day/season theme */
  accent: string;
  /** Subtle muted color for glass rim/caps */
  ink: string;
  /** Whether overall site theme is dark */
  isDark: boolean;
}

function parseHourProgress(timeLabel: string): { progress: number; minsLeft: number; minsElapsed: number } {
  const parts = timeLabel.split(":").map(Number);
  const mins = Number.isFinite(parts[1]) ? Math.min(59, Math.max(0, parts[1])) : 0;
  const secs = Number.isFinite(parts[2]) ? Math.min(59, Math.max(0, parts[2])) : 0;
  const elapsedSec = mins * 60 + secs;
  return {
    progress: elapsedSec / 3600,
    minsElapsed: mins,
    minsLeft: 60 - mins,
  };
}

/**
 * Interactive gyro-reactive liquid hourglass tied to the real hour (Asia/Kolkata).
 * - Upper bulb drains minute-by-minute; lower bulb fills minute-by-minute.
 * - Resets smoothly to full every hour on the hour (:00:00).
 * - Tilts and sloshes using real device gyroscope (`deviceorientation`) on mobile/tablets,
 *   and gracefully responds to mouse tilt on PC/laptops.
 * - Tapping on iOS 13+ requests DeviceOrientation permission cleanly.
 */
export function LiquidHourglass({ timeLabel, accent, ink, isDark }: LiquidHourglassProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const topClipId = `hg-top-${safeId}`;
  const botClipId = `hg-bot-${safeId}`;
  const streamGradId = `hg-grad-${safeId}`;

  const topLiquidRef = useRef<SVGPathElement>(null);
  const botLiquidRef = useRef<SVGPathElement>(null);
  const topHighlightRef = useRef<SVGPathElement>(null);
  const botHighlightRef = useRef<SVGPathElement>(null);
  const dropRef = useRef<SVGCircleElement>(null);
  const drop2Ref = useRef<SVGCircleElement>(null);
  const streamRef = useRef<SVGLineElement>(null);

  const progressRef = useRef(0);
  const targetTiltRef = useRef(0);
  const hasGyroRef = useRef(false);

  const { progress, minsElapsed, minsLeft } = parseHourProgress(timeLabel);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  // Listen to device orientation (gyro) on mobile/tablets and pointer tilt fallback on PC
  useEffect(() => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== "number") return;
      hasGyroRef.current = true;
      const clamped = Math.max(-35, Math.min(35, e.gamma));
      targetTiltRef.current = clamped * 0.72; // max ~±25°
    };

    const onPointerMove = (e: PointerEvent) => {
      if (hasGyroRef.current || e.pointerType === "touch") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      targetTiltRef.current = Math.max(-18, Math.min(18, nx * 34));
    };

    const onLeave = () => {
      if (!hasGyroRef.current) targetTiltRef.current = 0;
    };

    window.addEventListener("deviceorientation", onOrientation);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // 60fps damped spring physics for sloshing liquid meniscus & falling droplets (zero React re-renders)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = 0;
    let vel = 0;
    let rafId = 0;
    const start = performance.now();

    const makeLiquidPath = (
      surfaceY: number,
      tiltDeg: number,
      wavePhase: number,
      isBottom: boolean
    ): string => {
      const slope = Math.tan((tiltDeg * Math.PI) / 180) * 18;
      const waveAmp = reduced ? 0 : 1.15 + Math.min(2.2, Math.abs(vel) * 0.45);
      const yL = surfaceY - slope + Math.sin(wavePhase) * waveAmp;
      const yR = surfaceY + slope - Math.sin(wavePhase) * waveAmp;
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.4) * (waveAmp * 0.65);
      const bottomY = isBottom ? 98 : 50;
      return `M 2 ${yL.toFixed(2)} Q 32 ${yMid.toFixed(2)} 62 ${yR.toFixed(2)} L 62 ${bottomY} L 2 ${bottomY} Z`;
    };

    const makeMeniscusLine = (
      surfaceY: number,
      tiltDeg: number,
      wavePhase: number
    ): string => {
      const slope = Math.tan((tiltDeg * Math.PI) / 180) * 18;
      const waveAmp = reduced ? 0 : 1.15 + Math.min(2.2, Math.abs(vel) * 0.45);
      const yL = surfaceY - slope + Math.sin(wavePhase) * waveAmp;
      const yR = surfaceY + slope - Math.sin(wavePhase) * waveAmp;
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.4) * (waveAmp * 0.65);
      return `M 2 ${yL.toFixed(2)} Q 32 ${yMid.toFixed(2)} 62 ${yR.toFixed(2)}`;
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const p = progressRef.current;

      if (reduced) {
        angle = targetTiltRef.current;
      } else {
        // Spring-damper physics for realistic liquid slosh
        const force = (targetTiltRef.current - angle) * 0.085;
        vel = (vel + force) * 0.84;
        angle += vel;
      }

      const topSurfaceY = 48 - (1 - p) * 35; // 13 (full) -> 48 (empty)
      const botSurfaceY = 90 - p * 35;       // 90 (empty) -> 55 (full)

      const topD = makeLiquidPath(topSurfaceY, angle, t * 2.2, false);
      const botD = makeLiquidPath(botSurfaceY, angle, t * 2.5 + 1.1, true);
      topLiquidRef.current?.setAttribute("d", topD);
      botLiquidRef.current?.setAttribute("d", botD);

      topHighlightRef.current?.setAttribute("d", makeMeniscusLine(topSurfaceY, angle, t * 2.2));
      botHighlightRef.current?.setAttribute("d", makeMeniscusLine(botSurfaceY, angle, t * 2.5 + 1.1));

      // Animate falling liquid droplets from the neck (y=50) to lower liquid surface
      const span = Math.max(8, botSurfaceY - 50);
      if (dropRef.current) {
        const cy1 = 50 + ((t * 28) % span);
        dropRef.current.setAttribute("cy", cy1.toFixed(2));
        dropRef.current.setAttribute("opacity", p < 0.995 && !reduced ? "0.95" : "0");
      }
      if (drop2Ref.current) {
        const cy2 = 50 + (((t * 28) + span * 0.5) % span);
        drop2Ref.current.setAttribute("cy", cy2.toFixed(2));
        drop2Ref.current.setAttribute("opacity", p < 0.995 && !reduced ? "0.75" : "0");
      }
      if (streamRef.current) {
        streamRef.current.setAttribute("y2", Math.max(52, botSurfaceY).toFixed(2));
        streamRef.current.setAttribute("opacity", p < 0.995 ? "0.35" : "0");
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // iOS 13+ requires user gesture to enable real gyroscope
  const handleTap = () => {
    const dev = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof dev?.requestPermission === "function") {
      dev.requestPermission().catch(() => {});
    }
  };

  const glassStroke = isDark ? "rgba(255,255,255,0.38)" : "rgba(0,0,0,0.22)";
  const glassFill = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.42)";
  const capFill = isDark ? "rgba(255,255,255,0.28)" : ink;

  return (
    <button
      type="button"
      onClick={handleTap}
      title={`${minsElapsed}m elapsed · resets in ${minsLeft}m (tilt device or move cursor)`}
      aria-label={`Hourly liquid hourglass: ${minsElapsed} minutes elapsed, ${minsLeft} minutes until reset`}
      className="relative shrink-0 w-[56px] h-[88px] sm:w-[62px] sm:h-[96px] p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 rounded-[10px]"
    >
      <svg viewBox="0 0 64 100" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          {/* Upper bulb glass cavity */}
          <clipPath id={topClipId}>
            <path d="M 15 11 H 49 C 49 28 40 39 34 48 H 30 C 24 39 15 28 15 11 Z" />
          </clipPath>
          {/* Lower bulb glass cavity */}
          <clipPath id={botClipId}>
            <path d="M 30 52 H 34 C 40 61 49 72 49 89 H 15 C 15 72 24 61 30 52 Z" />
          </clipPath>
          <linearGradient id={streamGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Glass silhouette backdrop */}
        <path
          d="M 15 11 H 49 C 49 28 40 39 34 48 H 30 C 24 39 15 28 15 11 Z"
          fill={glassFill}
        />
        <path
          d="M 30 52 H 34 C 40 61 49 72 49 89 H 15 C 15 72 24 61 30 52 Z"
          fill={glassFill}
        />

        {/* Upper bulb sloshing liquid */}
        <g clipPath={`url(#${topClipId})`}>
          <path ref={topLiquidRef} fill={accent} fillOpacity="0.82" />
          <path
            ref={topHighlightRef}
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.2"
          />
        </g>

        {/* Lower bulb filling liquid */}
        <g clipPath={`url(#${botClipId})`}>
          <line
            ref={streamRef}
            x1="32"
            y1="50"
            x2="32"
            y2="88"
            stroke={`url(#${streamGradId})`}
            strokeWidth="1.6"
          />
          <circle ref={dropRef} cx="32" cy="54" r="1.9" fill={accent} />
          <circle ref={drop2Ref} cx="32" cy="68" r="1.4" fill={accent} />
          <path ref={botLiquidRef} fill={accent} fillOpacity="0.88" />
          <path
            ref={botHighlightRef}
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.2"
          />
        </g>

        {/* Subtle glass specular reflection highlights */}
        <path
          d="M 20 16 C 20 26 24 33 27.5 39"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M 20 84 C 20 76 23.5 68 27 61"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Glass outer contour */}
        <path
          d="M 15 11 H 49 C 49 28 40 39 34 48 H 30 C 24 39 15 28 15 11 Z"
          fill="none"
          stroke={glassStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M 30 52 H 34 C 40 61 49 72 49 89 H 15 C 15 72 24 61 30 52 Z"
          fill="none"
          stroke={glassStroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Neck collar */}
        <rect x="28.5" y="47.5" width="7" height="5" rx="2" fill={glassFill} stroke={glassStroke} strokeWidth="1.2" />

        {/* Top & bottom caps */}
        <rect x="10" y="6" width="44" height="5" rx="2.5" fill={capFill} fillOpacity="0.72" />
        <rect x="10" y="89" width="44" height="5" rx="2.5" fill={capFill} fillOpacity="0.72" />
      </svg>
    </button>
  );
}
