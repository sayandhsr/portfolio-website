"use client";

import React, { useEffect, useId, useRef, useState } from "react";

interface LiquidHourglassProps {
  /** Current Asia/Kolkata time string formatted HH:MM:SS */
  timeLabel: string;
  /** Subtle ink color for caps/labels */
  ink: string;
  /** Muted label color */
  muted: string;
  /** Whether overall site theme is dark */
  isDark: boolean;
}

function parseHourSeconds(timeLabel: string): number {
  const parts = timeLabel.split(":").map(Number);
  const mins = Number.isFinite(parts[1]) ? Math.min(59, Math.max(0, parts[1])) : 0;
  const secs = Number.isFinite(parts[2]) ? Math.min(59, Math.max(0, parts[2])) : 0;
  return mins * 60 + secs;
}

/**
 * Converts a bulb volume fraction `v` in [0, 1] to a visual fill height fraction
 * measured from the narrow neck (0) to the wide flat base (1).
 * Because the hourglass widens away from the neck, using v^(1/1.62) keeps total
 * apparent liquid volume visually constant across top + bottom bulbs.
 */
function volumeToHeightFromNeck(v: number): number {
  const clamped = Math.min(1, Math.max(0, v));
  return Math.pow(clamped, 1 / 1.62);
}

/**
 * Converts a bulb volume fraction `v` in [0, 1] to a visual fill height fraction
 * measured from the wide flat base (0) toward the narrow neck (1).
 */
function volumeToHeightFromBase(v: number): number {
  const clamped = Math.min(1, Math.max(0, v));
  return 1 - Math.pow(1 - clamped, 1 / 1.62);
}

/**
 * Passive, zero-flicker, gyro-reactive liquid hourglass with opaque black liquid.
 * - Constant conserved liquid volume draining minute-by-minute (resets every hour at :00:00).
 * - Uses ONE authoritative sensor (`deviceorientation` with heavy low-pass smoothing, deadzone,
 *   and 600ms flip debounce) to eliminate mobile flickering and vibration completely.
 * - Automatically falls back to gentle mouse tilt on laptops without gyro hardware.
 * - No tap/click button. When physically flipped upside down, drains backward showing `-1 sec`, `-2 sec`, ...
 */
export function LiquidHourglass({
  timeLabel,
  ink,
  muted,
  isDark,
}: LiquidHourglassProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const topClipId = `hg-top-${safeId}`;
  const botClipId = `hg-bot-${safeId}`;

  const [isReversed, setIsReversed] = useState(false);
  const [reverseSec, setReverseSec] = useState(0);

  const topLiquidRef = useRef<SVGPathElement>(null);
  const botLiquidRef = useRef<SVGPathElement>(null);
  const topMeniscusRef = useRef<SVGPathElement>(null);
  const botMeniscusRef = useRef<SVGPathElement>(null);
  const dropRef = useRef<SVGCircleElement>(null);
  const streamRef = useRef<SVGLineElement>(null);

  const baseSecRef = useRef(0);
  const reversedRef = useRef(false);
  const reverseSecRef = useRef(0);
  const targetTiltRef = useRef(0);
  const hasGyroRef = useRef(false);

  useEffect(() => {
    baseSecRef.current = parseHourSeconds(timeLabel);
  }, [timeLabel]);

  // Negative countdown while physically flipped upside down
  useEffect(() => {
    if (!isReversed) return;
    const timer = window.setInterval(() => {
      reverseSecRef.current += 1;
      setReverseSec(reverseSecRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isReversed]);

  // Single authoritative sensor source (deviceorientation) with smoothing, deadzone & 600ms debounce
  useEffect(() => {
    let smoothGamma = 0;
    let smoothBeta = 45;
    let pendingFlip: boolean | null = null;
    let pendingSince = 0;
    let permissionAsked = false;

    const commitFlip = (next: boolean) => {
      if (reversedRef.current !== next) {
        reversedRef.current = next;
        reverseSecRef.current = 0;
        setReverseSec(0);
        setIsReversed(next);
      }
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== "number" && typeof e.beta !== "number") return;
      hasGyroRef.current = true;

      // Low-pass EMA smoothing kills raw sensor jitter & buzzing completely
      if (typeof e.gamma === "number") {
        const clampedG = Math.max(-35, Math.min(35, e.gamma));
        smoothGamma += (clampedG - smoothGamma) * 0.12;
        // Deadzone of ±2.5° so a resting phone sits completely still
        const cleanG = Math.abs(smoothGamma) < 2.5 ? 0 : smoothGamma;
        targetTiltRef.current = cleanG * 0.58;
      }

      if (typeof e.beta === "number") {
        smoothBeta += (e.beta - smoothBeta) * 0.12;

        // Hysteresis zone avoids rapid toggling near horizontal
        let desired: boolean | null = null;
        if (smoothBeta < -45 || Math.abs(smoothBeta) > 135) {
          desired = true;
        } else if (smoothBeta > 15 && smoothBeta < 95) {
          desired = false;
        }

        if (desired !== null && desired !== reversedRef.current) {
          const now = performance.now();
          if (pendingFlip !== desired) {
            pendingFlip = desired;
            pendingSince = now;
          } else if (now - pendingSince >= 600) {
            commitFlip(desired);
            pendingFlip = null;
          }
        } else {
          pendingFlip = null;
        }
      }
    };

    // Screen orientation fallback (only when browser reports 180° portrait-secondary)
    const onScreenOrientation = () => {
      if (hasGyroRef.current) return;
      const angle = window.screen?.orientation?.angle ?? 0;
      if (angle === 180) commitFlip(true);
      else if (angle === 0) commitFlip(false);
    };

    // Silent one-time iOS 13+ permission request on first normal interaction anywhere on page
    const maybeRequestPermission = () => {
      if (permissionAsked) return;
      permissionAsked = true;
      const devO = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">;
      };
      if (typeof devO?.requestPermission === "function") {
        devO.requestPermission().catch(() => {});
      }
    };

    // Gentle pointer tilt fallback on laptops/PCs without hardware gyro sensors
    const onPointerMove = (e: PointerEvent) => {
      if (hasGyroRef.current || e.pointerType === "touch") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      targetTiltRef.current = Math.max(-14, Math.min(14, nx * 26));
    };

    const onLeave = () => {
      if (!hasGyroRef.current) targetTiltRef.current = 0;
    };

    window.addEventListener("deviceorientation", onOrientation);
    window.addEventListener("pointerdown", maybeRequestPermission, { passive: true, once: true });
    window.screen?.orientation?.addEventListener?.("change", onScreenOrientation);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    onScreenOrientation();

    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("pointerdown", maybeRequestPermission);
      window.screen?.orientation?.removeEventListener?.("change", onScreenOrientation);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Calm, silky 60fps liquid rendering (zero React re-renders per frame)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tilt = 0;
    let vel = 0;
    let rafId = 0;
    const start = performance.now();

    const makeWavePath = (
      surfaceY: number,
      slope: number,
      wavePhase: number,
      fillTowardY: number,
      amp: number
    ): string => {
      const yL = surfaceY - slope + Math.sin(wavePhase) * amp;
      const yR = surfaceY + slope - Math.sin(wavePhase) * amp;
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.2) * (amp * 0.45);
      return `M 2 ${yL.toFixed(2)} Q 32 ${yMid.toFixed(2)} 62 ${yR.toFixed(2)} L 62 ${fillTowardY} L 2 ${fillTowardY} Z`;
    };

    const makeMeniscus = (
      surfaceY: number,
      slope: number,
      wavePhase: number,
      amp: number
    ): string => {
      const yL = surfaceY - slope + Math.sin(wavePhase) * amp;
      const yR = surfaceY + slope - Math.sin(wavePhase) * amp;
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.2) * (amp * 0.45);
      return `M 2 ${yL.toFixed(2)} Q 32 ${yMid.toFixed(2)} 62 ${yR.toFixed(2)}`;
    };

    // Total liquid volume equals 1.0 of a single bulb's capacity (split cleanly between top + bottom)
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const reversed = reversedRef.current;

      if (reduced) {
        tilt = targetTiltRef.current;
      } else {
        // Heavily damped spring so liquid feels thick, calm, and never vibrates
        const force = (targetTiltRef.current - tilt) * 0.055;
        vel = (vel + force) * 0.86;
        tilt += vel;
      }

      const effectiveSec = reversed
        ? Math.max(0, baseSecRef.current - reverseSecRef.current)
        : baseSecRef.current;

      // Exact conserved volume split: vTop + vBot ALWAYS equals 1.00
      const vBot = Math.min(0.98, Math.max(0.02, effectiveSec / 3600));
      const vTop = 1 - vBot;

      const worldTilt = reversed ? -tilt : tilt;
      const slope = Math.tan((worldTilt * Math.PI) / 180) * 16;
      const amp = reduced ? 0 : 0.48 + Math.min(1.1, Math.abs(vel) * 0.25);

      const topH = 38; // inner bulb height (y 10..48 or y 52..90)

      if (!reversed) {
        // Upright: top bulb drains toward neck (y=48); bottom bulb fills up from base (y=90)
        const topSurfaceY = 48 - volumeToHeightFromNeck(vTop) * topH;
        const botSurfaceY = 90 - volumeToHeightFromBase(vBot) * topH;

        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 1.4, 50, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 1.6 + 0.9, 98, amp));
        topMeniscusRef.current?.setAttribute("d", makeMeniscus(topSurfaceY, slope, t * 1.4, amp));
        botMeniscusRef.current?.setAttribute("d", makeMeniscus(botSurfaceY, slope, t * 1.6 + 0.9, amp));

        const span = Math.max(6, botSurfaceY - 50);
        const flowing = vTop > 0.02;
        if (dropRef.current) {
          dropRef.current.setAttribute("cy", (50 + ((t * 24) % span)).toFixed(2));
          dropRef.current.setAttribute("opacity", flowing && !reduced ? "1" : "0");
        }
        if (streamRef.current) {
          streamRef.current.setAttribute("y1", "50");
          streamRef.current.setAttribute("y2", Math.max(52, botSurfaceY).toFixed(2));
          streamRef.current.setAttribute("opacity", flowing ? "0.85" : "0");
        }
      } else {
        // Physically flipped 180°: lower bulb (now on top!) drains toward neck (y=52);
        // upper bulb (now on bottom!) fills from flat end (y=10) toward neck (y=48).
        const botSurfaceY = 52 + volumeToHeightFromNeck(vBot) * topH;
        const topSurfaceY = 10 + volumeToHeightFromBase(vTop) * topH;

        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 1.6 + 0.5, 2, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 1.4, 50, amp));
        topMeniscusRef.current?.setAttribute("d", makeMeniscus(topSurfaceY, slope, t * 1.6 + 0.5, amp));
        botMeniscusRef.current?.setAttribute("d", makeMeniscus(botSurfaceY, slope, t * 1.4, amp));

        const span = Math.max(6, 50 - topSurfaceY);
        const flowing = vBot > 0.02;
        if (dropRef.current) {
          dropRef.current.setAttribute("cy", (50 - ((t * 24) % span)).toFixed(2));
          dropRef.current.setAttribute("opacity", flowing && !reduced ? "1" : "0");
        }
        if (streamRef.current) {
          streamRef.current.setAttribute("y1", "50");
          streamRef.current.setAttribute("y2", Math.min(48, topSurfaceY).toFixed(2));
          streamRef.current.setAttribute("opacity", flowing ? "0.85" : "0");
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const minsElapsed = Math.floor(parseHourSeconds(timeLabel) / 60);
  const minsLeft = 60 - minsElapsed;

  // Solid opaque black liquid — crisp against frosted glass in BOTH light and dark themes
  const liquidColor = "#0C0E10";
  const glassFill = isDark ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.68)";
  const glassStroke = isDark ? "rgba(255,255,255,0.52)" : "rgba(12,14,16,0.34)";
  const capFill = isDark ? "rgba(255,255,255,0.46)" : ink;
  const meniscusStroke = "rgba(255,255,255,0.52)";

  return (
    <div
      role="img"
      aria-label={
        isReversed
          ? `Reversed liquid hourglass: minus ${reverseSec} seconds`
          : `Hourly black liquid hourglass: ${minsElapsed} minutes elapsed, ${minsLeft} minutes until reset`
      }
      className="flex flex-col items-center justify-center gap-1.5 shrink-0 select-none pointer-events-none"
    >
      <div className="relative w-[88px] h-[146px] sm:w-[100px] sm:h-[166px] xl:w-[116px] xl:h-[190px]">
        <svg viewBox="0 0 64 100" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id={topClipId}>
              <path d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z" />
            </clipPath>
            <clipPath id={botClipId}>
              <path d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z" />
            </clipPath>
          </defs>

          {/* Clean frosted glass cavity */}
          <path d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z" fill={glassFill} />
          <path d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z" fill={glassFill} />

          {/* Falling opaque black stream & single clean droplet */}
          <line ref={streamRef} x1="32" y1="50" x2="32" y2="88" stroke={liquidColor} strokeWidth="1.8" />
          <circle ref={dropRef} cx="32" cy="56" r="1.9" fill={liquidColor} />

          {/* Upper bulb — solid opaque black liquid */}
          <g clipPath={`url(#${topClipId})`}>
            <path ref={topLiquidRef} fill={liquidColor} fillOpacity="1" />
            <path ref={topMeniscusRef} fill="none" stroke={meniscusStroke} strokeWidth="1.2" />
          </g>

          {/* Lower bulb — solid opaque black liquid */}
          <g clipPath={`url(#${botClipId})`}>
            <path ref={botLiquidRef} fill={liquidColor} fillOpacity="1" />
            <path ref={botMeniscusRef} fill="none" stroke={meniscusStroke} strokeWidth="1.2" />
          </g>

          {/* Crisp specular glass highlight streaks */}
          <path
            d="M 19 16 C 19 26 23.5 33 27 39"
            fill="none"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M 19 84 C 19 76 23.5 68 27 61"
            fill="none"
            stroke="rgba(255,255,255,0.52)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Outer glass outlines */}
          <path
            d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z"
            fill="none"
            stroke={glassStroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <path
            d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z"
            fill="none"
            stroke={glassStroke}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />

          {/* Neck collar */}
          <rect
            x="28"
            y="47.3"
            width="8"
            height="5.4"
            rx="2.2"
            fill={glassFill}
            stroke={glassStroke}
            strokeWidth="1.25"
          />

          {/* Top & bottom caps */}
          <rect x="9" y="5.5" width="46" height="5.5" rx="2.75" fill={capFill} fillOpacity="0.82" />
          <rect x="9" y="89" width="46" height="5.5" rx="2.75" fill={capFill} fillOpacity="0.82" />
        </svg>
      </div>

      {/* Show negative countdown ONLY when physically flipped upside down */}
      {isReversed ? (
        <span
          className="text-[0.75rem] font-semibold tabular-nums whitespace-nowrap leading-none"
          style={{ color: muted }}
        >
          -{reverseSec} sec
        </span>
      ) : null}
    </div>
  );
}
