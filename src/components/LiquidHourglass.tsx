"use client";

import React, { useEffect, useId, useRef, useState } from "react";

interface LiquidHourglassProps {
  /** Current Asia/Kolkata time string formatted HH:MM:SS */
  timeLabel: string;
  /** Subtle ink color for glass caps */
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
 * Conical volume-to-height helpers so total visible liquid (top + bottom)
 * always appears constant as minutes pass across the hour.
 */
function volumeToHeightFromNeck(v: number): number {
  return Math.pow(Math.min(1, Math.max(0, v)), 1 / 1.62);
}

function volumeToHeightFromBase(v: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 1 / 1.62);
}

/**
 * Sculpted teardrop SVG path centered at (cx, cy), pointing along `dir` (+1 down, -1 up).
 */
function makeTeardropPath(cx: number, cy: number, r: number, dir: 1 | -1): string {
  const tipY = cy - dir * r * 1.65;
  const baseY = cy + dir * r;
  return [
    `M ${cx.toFixed(2)} ${tipY.toFixed(2)}`,
    `C ${(cx + r * 0.95).toFixed(2)} ${(cy - dir * r * 0.35).toFixed(2)} ${(cx + r).toFixed(2)} ${(cy + dir * r * 0.55).toFixed(2)} ${cx.toFixed(2)} ${baseY.toFixed(2)}`,
    `C ${(cx - r).toFixed(2)} ${(cy + dir * r * 0.55).toFixed(2)} ${(cx - r * 0.95).toFixed(2)} ${(cy - dir * r * 0.35).toFixed(2)} ${cx.toFixed(2)} ${tipY.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Calm, zero-flicker, opaque black liquid hourglass:
 * - Glass NEVER rotates on screen. Only the liquid and falling teardrop respond to gravity & tilt.
 * - Single realistic teardrop forms at the neck, detaches, and accelerates under gravity
 *   (NO continuous stream line).
 * - Constant conserved liquid volume resetting every hour on the hour (:00:00).
 * - Smooth EMA-filtered `deviceorientation` with deadzone and 550ms flip debounce kills jitter.
 * - When physically flipped upside down, the liquid smoothly inverts to the opposite side,
 *   droplets fall toward Earth, and time counts `-1 sec`, `-2 sec`, ... underneath.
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
  const dropRef = useRef<SVGPathElement>(null);

  const baseSecRef = useRef(0);
  const reversedRef = useRef(false);
  const reverseSecRef = useRef(0);
  const targetTiltRef = useRef(0);
  const hasGyroRef = useRef(false);

  useEffect(() => {
    baseSecRef.current = parseHourSeconds(timeLabel);
  }, [timeLabel]);

  // Count negative seconds (-1 sec, -2 sec, ...) while physically flipped upside down
  useEffect(() => {
    if (!isReversed) return;
    const timer = window.setInterval(() => {
      reverseSecRef.current += 1;
      setReverseSec(reverseSecRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isReversed]);

  // Single authoritative gyro sensor with EMA smoothing, deadzone & 550ms flip debounce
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

      if (typeof e.gamma === "number") {
        const clampedG = Math.max(-35, Math.min(35, e.gamma));
        smoothGamma += (clampedG - smoothGamma) * 0.1;
        const cleanG = Math.abs(smoothGamma) < 2.5 ? 0 : smoothGamma;
        targetTiltRef.current = cleanG * 0.56;
      }

      if (typeof e.beta === "number") {
        smoothBeta += (e.beta - smoothBeta) * 0.12;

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
          } else if (now - pendingSince >= 550) {
            commitFlip(desired);
            pendingFlip = null;
          }
        } else {
          pendingFlip = null;
        }
      }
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
      targetTiltRef.current = Math.max(-14, Math.min(14, nx * 24));
    };

    const onLeave = () => {
      if (!hasGyroRef.current) targetTiltRef.current = 0;
    };

    window.addEventListener("deviceorientation", onOrientation);
    window.addEventListener("pointerdown", maybeRequestPermission, { passive: true, once: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
      window.removeEventListener("pointerdown", maybeRequestPermission);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Calm 60fps liquid simulation (stationary glass, moving liquid + single teardrop)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tilt = 0;
    let vel = 0;
    let gravBlend = 0; // smoothly lerps 0 (upright +Y) <-> 1 (flipped -Y) so liquid slides cleanly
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
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.15) * (amp * 0.45);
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
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.15) * (amp * 0.45);
      return `M 2 ${yL.toFixed(2)} Q 32 ${yMid.toFixed(2)} 62 ${yR.toFixed(2)}`;
    };

    const bulbH = 38;
    const dropCycleSec = 1.9; // calm realistic single drop every ~1.9 seconds

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const reversed = reversedRef.current;

      if (reduced) {
        tilt = targetTiltRef.current;
        gravBlend = reversed ? 1 : 0;
      } else {
        const force = (targetTiltRef.current - tilt) * 0.05;
        vel = (vel + force) * 0.87;
        tilt += vel;
        // Smooth transition when gravity inverts so liquid settles instead of teleporting
        const targetG = reversed ? 1 : 0;
        gravBlend += (targetG - gravBlend) * 0.09;
      }

      const effectiveSec = reversed
        ? Math.max(0, baseSecRef.current - reverseSecRef.current)
        : baseSecRef.current;

      // Constant conserved liquid volume split: vTop + vBot ALWAYS equals 1.00
      const vBot = Math.min(0.98, Math.max(0.02, effectiveSec / 3600));
      const vTop = 1 - vBot;

      const worldTilt = reversed ? -tilt : tilt;
      const slope = Math.tan((worldTilt * Math.PI) / 180) * 15;
      const amp = reduced ? 0 : 0.42 + Math.min(0.9, Math.abs(vel) * 0.22);

      // Upright surface Ys (gravity down -> +Y)
      const upTopY = 48 - volumeToHeightFromNeck(vTop) * bulbH;
      const upBotY = 90 - volumeToHeightFromBase(vBot) * bulbH;

      // Inverted surface Ys (gravity up in screen coords -> -Y, liquid settles on opposite wall!)
      const invTopY = 10 + volumeToHeightFromBase(vTop) * bulbH;
      const invBotY = 52 + volumeToHeightFromNeck(vBot) * bulbH;

      const isMostlyInverted = gravBlend >= 0.5;
      const topSurfaceY = upTopY + (invTopY - upTopY) * gravBlend;
      const botSurfaceY = upBotY + (invBotY - upBotY) * gravBlend;

      if (!isMostlyInverted) {
        // Fill below each surface (toward neck y=50 and base y=98)
        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 1.25, 50, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 1.4 + 0.8, 98, amp));
      } else {
        // Fill above each surface in local SVG coords (toward top cap y=2 and neck y=50)
        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 1.4 + 0.5, 2, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 1.25, 50, amp));
      }

      topMeniscusRef.current?.setAttribute("d", makeMeniscus(topSurfaceY, slope, t * 1.25, amp));
      botMeniscusRef.current?.setAttribute("d", makeMeniscus(botSurfaceY, slope, t * 1.4 + 0.8, amp));

      // Single realistic teardrop: forms gently at neck (0..0.38), falls with gravity (0.38..1.0)
      if (dropRef.current) {
        const flowing = isMostlyInverted ? vBot > 0.02 : vTop > 0.02;
        if (!flowing || reduced) {
          dropRef.current.setAttribute("opacity", "0");
        } else {
          const phase = (t % dropCycleSec) / dropCycleSec;
          const dir: 1 | -1 = isMostlyInverted ? -1 : 1;
          const startY = dir === 1 ? 52.5 : 47.5;
          const endY = dir === 1 ? Math.max(55, botSurfaceY - 1.5) : Math.min(45, topSurfaceY + 1.5);
          const span = endY - startY;

          if (phase < 0.36) {
            // Surface-tension growth right under the neck
            const grow = phase / 0.36;
            const radius = 0.8 + grow * 1.95;
            const cy = startY + dir * grow * 1.2;
            dropRef.current.setAttribute("d", makeTeardropPath(32, cy, radius, dir));
            dropRef.current.setAttribute("opacity", "1");
          } else {
            // Smooth gravitational fall (quadratic acceleration u^2)
            const u = (phase - 0.36) / 0.64;
            const eased = u * u;
            const cy = startY + dir * 1.2 + span * eased;
            const opacity = u > 0.92 ? (1 - u) / 0.08 : 1;
            dropRef.current.setAttribute("d", makeTeardropPath(32, cy, 2.75, dir));
            dropRef.current.setAttribute("opacity", opacity.toFixed(2));
          }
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
  const meniscusStroke = "rgba(255,255,255,0.5)";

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

          {/* Clean stationary frosted glass cavity */}
          <path d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z" fill={glassFill} />
          <path d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z" fill={glassFill} />

          {/* Upper bulb — opaque black liquid */}
          <g clipPath={`url(#${topClipId})`}>
            <path ref={topLiquidRef} fill={liquidColor} fillOpacity="1" />
            <path ref={topMeniscusRef} fill="none" stroke={meniscusStroke} strokeWidth="1.2" />
          </g>

          {/* Lower bulb — opaque black liquid */}
          <g clipPath={`url(#${botClipId})`}>
            <path ref={botLiquidRef} fill={liquidColor} fillOpacity="1" />
            <path ref={botMeniscusRef} fill="none" stroke={meniscusStroke} strokeWidth="1.2" />
          </g>

          {/* Single realistic falling teardrop (NO continuous line!) */}
          <path ref={dropRef} fill={liquidColor} fillOpacity="1" />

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

      {/* Negative countdown appears cleanly only while physically flipped upside down */}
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
