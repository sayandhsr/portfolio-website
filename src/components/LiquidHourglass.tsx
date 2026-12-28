"use client";

import React, { useEffect, useId, useRef, useState } from "react";

interface LiquidHourglassProps {
  /** Current Asia/Kolkata time string formatted HH:MM:SS */
  timeLabel: string;
  /** Accent color from the active day/season theme */
  accent: string;
  /** Subtle ink color for glass rim/caps/labels */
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
 * Large interactive gyro-reactive liquid hourglass with TRUE Earth-gravity physics:
 *
 * - Upright (normal): upper bulb (`topClip`) drains down into lower bulb (`botClip`).
 * - Physically rotated device 180° upside down (`gravityFlipped`):
 *     * Glass stays fixed to the screen (`0°`), because YOU rotated the phone!
 *     * Real gravity now points toward the top edge of the screen (Earth DOWN),
 *       so liquid in the lower bulb (`botClip`, now physically on top) drains
 *       into the upper bulb (`topClip`, now physically on bottom) with droplets
 *       falling straight toward Earth, and time counts `-1 sec`, `-2 sec`, ...
 * - Tap/click flip on stationary PC/laptop (`tapFlipped`):
 *     * Visually rotates the glass `180°` so the bottom bulb moves to the top,
 *       and drains downward into the opposite bulb with `-1 sec`, `-2 sec`, ...
 */
export function LiquidHourglass({
  timeLabel,
  accent,
  ink,
  muted,
  isDark,
}: LiquidHourglassProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const topClipId = `hg-top-${safeId}`;
  const botClipId = `hg-bot-${safeId}`;
  const streamGradId = `hg-grad-${safeId}`;

  const [gravityFlipped, setGravityFlipped] = useState(false);
  const [tapFlipped, setTapFlipped] = useState(false);
  const [reverseSec, setReverseSec] = useState(0);

  const isReversed = gravityFlipped !== tapFlipped; // XOR: flipping an upside-down phone restores normal flow

  const glassGroupRef = useRef<SVGGElement>(null);
  const topLiquidRef = useRef<SVGPathElement>(null);
  const botLiquidRef = useRef<SVGPathElement>(null);
  const topHighlightRef = useRef<SVGPathElement>(null);
  const botHighlightRef = useRef<SVGPathElement>(null);
  const dropRef = useRef<SVGCircleElement>(null);
  const drop2Ref = useRef<SVGCircleElement>(null);
  const streamRef = useRef<SVGLineElement>(null);

  const baseSecRef = useRef(0);
  const gravityFlippedRef = useRef(false);
  const tapFlippedRef = useRef(false);
  const reverseSecRef = useRef(0);
  const targetTiltRef = useRef(0);
  const hasSensorRef = useRef(false);

  useEffect(() => {
    baseSecRef.current = parseHourSeconds(timeLabel);
  }, [timeLabel]);

  useEffect(() => {
    gravityFlippedRef.current = gravityFlipped;
  }, [gravityFlipped]);

  useEffect(() => {
    tapFlippedRef.current = tapFlipped;
  }, [tapFlipped]);

  // Count negative seconds (-1 sec, -2 sec, ..., -60 sec ...) whenever flow is reversed
  useEffect(() => {
    if (!isReversed) return;
    const timer = window.setInterval(() => {
      reverseSecRef.current += 1;
      setReverseSec(reverseSecRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isReversed]);

  // Real gravity sensors (`devicemotion`, `deviceorientation`, `screen.orientation`) + PC mouse tilt
  useEffect(() => {
    const applyGravityFlip = (shouldFlip: boolean) => {
      if (gravityFlippedRef.current !== shouldFlip) {
        gravityFlippedRef.current = shouldFlip;
        reverseSecRef.current = 0;
        setReverseSec(0);
        setGravityFlipped(shouldFlip);
      }
    };

    // 1. Best accuracy: raw accelerometer gravity vector (works at any orientation/platform)
    const onMotion = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (!g || typeof g.x !== "number" || typeof g.y !== "number") return;
      hasSensorRef.current = true;

      // On mobile browsers: upright portrait has g.y ≈ -9.8; upside-down portrait has g.y ≈ +9.8.
      // (Some platforms invert the sign convention — combined with screen.orientation & beta below.)
      if (g.y > 4.2) {
        applyGravityFlip(true);
      } else if (g.y < -4.2) {
        applyGravityFlip(false);
      }

      // Compute continuous tilt angle relative to Earth gravity
      const deg = (Math.atan2(g.x, Math.abs(g.y) + 0.001) * 180) / Math.PI;
      targetTiltRef.current = Math.max(-28, Math.min(28, deg * 0.85));
    };

    // 2. Orientation fallback (`beta` front/back flip + `gamma` left/right tilt)
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === "number" && !hasSensorRef.current) {
        const clamped = Math.max(-35, Math.min(35, e.gamma));
        targetTiltRef.current = clamped * 0.72;
      }
      if (typeof e.beta === "number") {
        hasSensorRef.current = true;
        // Portrait upside-down reports beta in [-180, -35] or > 125 depending on device tilt
        if (e.beta < -35 || Math.abs(e.beta) > 125) {
          applyGravityFlip(true);
        } else if (e.beta > 20 && e.beta < 105) {
          applyGravityFlip(false);
        }
      }
    };

    // 3. Browser screen orientation angle (180° = portrait-secondary upside down)
    const onScreenOrientation = () => {
      const angle = window.screen?.orientation?.angle ?? 0;
      if (angle === 180) applyGravityFlip(true);
      else if (angle === 0) applyGravityFlip(false);
    };

    // 4. PC / Laptop gentle pointer tilt fallback (when no physical gyro sensor has reported)
    const onPointerMove = (e: PointerEvent) => {
      if (hasSensorRef.current || e.pointerType === "touch") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      targetTiltRef.current = Math.max(-18, Math.min(18, nx * 34));
    };

    const onLeave = () => {
      if (!hasSensorRef.current) targetTiltRef.current = 0;
    };

    window.addEventListener("devicemotion", onMotion);
    window.addEventListener("deviceorientation", onOrientation);
    window.screen?.orientation?.addEventListener?.("change", onScreenOrientation);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    onScreenOrientation();

    return () => {
      window.removeEventListener("devicemotion", onMotion);
      window.removeEventListener("deviceorientation", onOrientation);
      window.screen?.orientation?.removeEventListener?.("change", onScreenOrientation);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // 60fps damped spring physics: glass rotation (ONLY for manual tap/click), liquid slosh & gravity flow
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tilt = 0;
    let tiltVel = 0;
    let glassAngle = 0;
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
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.4) * (amp * 0.65);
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
      const yMid = (yL + yR) / 2 + Math.cos(wavePhase * 1.4) * (amp * 0.65);
      return `M 2 ${yL.toFixed(2)} Q 32 ${yMid.toFixed(2)} 62 ${yR.toFixed(2)}`;
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const gFlip = gravityFlippedRef.current;
      const tFlip = tapFlippedRef.current;
      const reversed = gFlip !== tFlip;

      // Rotate the SVG ONLY when manually tapped/clicked on screen — NOT when the user physically flips their phone!
      const targetGlassAngle = tFlip ? 180 : 0;
      if (reduced) {
        glassAngle = targetGlassAngle;
        tilt = targetTiltRef.current;
      } else {
        glassAngle += (targetGlassAngle - glassAngle) * 0.14;
        const force = (targetTiltRef.current - tilt) * 0.085;
        tiltVel = (tiltVel + force) * 0.84;
        tilt += tiltVel;
      }

      glassGroupRef.current?.setAttribute(
        "transform",
        `rotate(${glassAngle.toFixed(2)} 32 50)`
      );

      // Effective progress p in [0, 1] — reverses smoothly every second when upside down
      const effectiveSec = reversed
        ? Math.max(0, baseSecRef.current - reverseSecRef.current)
        : baseSecRef.current;
      const p = Math.min(1, Math.max(0, effectiveSec / 3600));

      const worldTilt = reversed ? -tilt : tilt;
      const slope = Math.tan((worldTilt * Math.PI) / 180) * 19;
      const amp = reduced ? 0 : 1.15 + Math.min(2.6, Math.abs(tiltVel) * 0.45);

      if (!reversed) {
        // Normal gravity (toward local +Y): topClip drains down -> botClip fills up
        const topSurfaceY = 48 - (1 - p) * 35; // 13 (full) -> 48 (empty)
        const botSurfaceY = 90 - p * 35;       // 90 (empty) -> 55 (full)

        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 2.2, 50, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 2.5 + 1.1, 98, amp));
        topHighlightRef.current?.setAttribute("d", makeMeniscus(topSurfaceY, slope, t * 2.2, amp));
        botHighlightRef.current?.setAttribute("d", makeMeniscus(botSurfaceY, slope, t * 2.5 + 1.1, amp));

        const span = Math.max(8, botSurfaceY - 50);
        const flowing = p < 0.995;
        if (dropRef.current) {
          dropRef.current.setAttribute("cy", (50 + ((t * 32) % span)).toFixed(2));
          dropRef.current.setAttribute("opacity", flowing && !reduced ? "0.95" : "0");
        }
        if (drop2Ref.current) {
          drop2Ref.current.setAttribute("cy", (50 + (((t * 32) + span * 0.5) % span)).toFixed(2));
          drop2Ref.current.setAttribute("opacity", flowing && !reduced ? "0.75" : "0");
        }
        if (streamRef.current) {
          streamRef.current.setAttribute("y1", "50");
          streamRef.current.setAttribute("y2", Math.max(52, botSurfaceY).toFixed(2));
          streamRef.current.setAttribute("opacity", flowing ? "0.42" : "0");
        }
      } else {
        // Reversed gravity (toward local -Y): botClip (physically on top!) drains -> topClip (physically on bottom!) fills!
        const oldTopFill = 1 - p; // collects toward local y=2 (screen top = Earth bottom when phone flipped!)
        const oldBotFill = p;     // drains toward local y=50 (neck)

        const topSurfaceY = 10 + oldTopFill * 36; // 10 empty -> 46 full
        const botSurfaceY = 52 + oldBotFill * 36; // 52 empty -> 88 full

        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 2.5 + 0.7, 2, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 2.2, 50, amp));
        topHighlightRef.current?.setAttribute("d", makeMeniscus(topSurfaceY, slope, t * 2.5 + 0.7, amp));
        botHighlightRef.current?.setAttribute("d", makeMeniscus(botSurfaceY, slope, t * 2.2, amp));

        // Droplets fall from neck (local y=50) toward local topSurfaceY (physically downward toward Earth!)
        const span = Math.max(8, 50 - topSurfaceY);
        const flowing = p > 0.005;
        if (dropRef.current) {
          dropRef.current.setAttribute("cy", (50 - ((t * 32) % span)).toFixed(2));
          dropRef.current.setAttribute("opacity", flowing && !reduced ? "0.95" : "0");
        }
        if (drop2Ref.current) {
          drop2Ref.current.setAttribute("cy", (50 - (((t * 32) + span * 0.5) % span)).toFixed(2));
          drop2Ref.current.setAttribute("opacity", flowing && !reduced ? "0.75" : "0");
        }
        if (streamRef.current) {
          streamRef.current.setAttribute("y1", "50");
          streamRef.current.setAttribute("y2", Math.min(48, topSurfaceY).toFixed(2));
          streamRef.current.setAttribute("opacity", flowing ? "0.42" : "0");
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleTap = () => {
    // Request iOS 13+ orientation & motion permissions cleanly on tap
    const devO = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    const devM = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof devO?.requestPermission === "function") devO.requestPermission().catch(() => {});
    if (typeof devM?.requestPermission === "function") devM.requestPermission().catch(() => {});

    reverseSecRef.current = 0;
    setReverseSec(0);
    setTapFlipped((prev) => !prev);
  };

  const minsElapsed = Math.floor(parseHourSeconds(timeLabel) / 60);
  const minsLeft = 60 - minsElapsed;
  const glassStroke = isDark ? "rgba(255,255,255,0.42)" : "rgba(0,0,0,0.24)";
  const glassFill = isDark ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.48)";
  const capFill = isDark ? "rgba(255,255,255,0.34)" : ink;

  return (
    <div className="flex flex-col items-center justify-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={handleTap}
        title={
          isReversed
            ? `Reversed: -${reverseSec} sec · rotate upright or tap to restore`
            : `${minsElapsed}m elapsed · resets in ${minsLeft}m · rotate device or tap to flip`
        }
        aria-label={
          isReversed
            ? `Reversed hourglass: minus ${reverseSec} seconds. Liquid pouring back into opposite bulb.`
            : `Hourly liquid hourglass: ${minsElapsed} minutes elapsed, ${minsLeft} minutes until reset. Rotate device or tap to flip.`
        }
        className="relative w-[84px] h-[138px] sm:w-[96px] sm:h-[158px] xl:w-[112px] xl:h-[184px] p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 rounded-[14px] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
      >
        <svg viewBox="0 0 64 100" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id={topClipId}>
              <path d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z" />
            </clipPath>
            <clipPath id={botClipId}>
              <path d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z" />
            </clipPath>
            <linearGradient id={streamGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.55" />
            </linearGradient>
          </defs>

          <g ref={glassGroupRef}>
            <path d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z" fill={glassFill} />
            <path d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z" fill={glassFill} />

            <line
              ref={streamRef}
              x1="32"
              y1="50"
              x2="32"
              y2="88"
              stroke={`url(#${streamGradId})`}
              strokeWidth="1.9"
            />
            <circle ref={dropRef} cx="32" cy="54" r="2.1" fill={accent} />
            <circle ref={drop2Ref} cx="32" cy="68" r="1.5" fill={accent} />

            <g clipPath={`url(#${topClipId})`}>
              <path ref={topLiquidRef} fill={accent} fillOpacity="0.86" />
              <path ref={topHighlightRef} fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" />
            </g>

            <g clipPath={`url(#${botClipId})`}>
              <path ref={botLiquidRef} fill={accent} fillOpacity="0.9" />
              <path ref={botHighlightRef} fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" />
            </g>

            <path
              d="M 19 16 C 19 26 23.5 33 27 39"
              fill="none"
              stroke="rgba(255,255,255,0.58)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M 19 84 C 19 76 23.5 68 27 61"
              fill="none"
              stroke="rgba(255,255,255,0.46)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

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

            <rect x="9" y="5.5" width="46" height="5.5" rx="2.75" fill={capFill} fillOpacity="0.76" />
            <rect x="9" y="89" width="46" height="5.5" rx="2.75" fill={capFill} fillOpacity="0.76" />
          </g>
        </svg>
      </button>

      <span
        className="text-[0.75rem] font-semibold tabular-nums whitespace-nowrap leading-none"
        style={{ color: isReversed ? accent : muted }}
      >
        {isReversed ? `-${reverseSec} sec` : "Tap / flip"}
      </span>
    </div>
  );
}
