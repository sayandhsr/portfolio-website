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
 * Large interactive gyro-reactive liquid hourglass tied to the real hour (Asia/Kolkata).
 * - Upright: upper bulb drains minute-by-minute, resetting every hour (:00:00).
 * - Tilting phone (gyro `gamma`) or moving mouse (PC) tilts & sloshes the liquid realistically.
 * - Flipping the phone upside down (`|beta| > 105°`) OR tapping/clicking the hourglass flips it 180°:
 *   gravity reverses the liquid back through the neck and displays a live negative countdown
 *   (`-1 sec`, `-2 sec`, ..., `-60 sec`, etc.) until flipped back upright.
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

  const [flipped, setFlipped] = useState(false);
  const [reverseSec, setReverseSec] = useState(0);

  const glassGroupRef = useRef<SVGGElement>(null);
  const topLiquidRef = useRef<SVGPathElement>(null);
  const botLiquidRef = useRef<SVGPathElement>(null);
  const topHighlightRef = useRef<SVGPathElement>(null);
  const botHighlightRef = useRef<SVGPathElement>(null);
  const dropRef = useRef<SVGCircleElement>(null);
  const drop2Ref = useRef<SVGCircleElement>(null);
  const streamRef = useRef<SVGLineElement>(null);

  const baseSecRef = useRef(0);
  const flippedRef = useRef(false);
  const reverseSecRef = useRef(0);
  const targetTiltRef = useRef(0);
  const hasGyroRef = useRef(false);
  const manualFlipRef = useRef(false);

  // Sync live hour seconds when not flipped
  useEffect(() => {
    baseSecRef.current = parseHourSeconds(timeLabel);
  }, [timeLabel]);

  useEffect(() => {
    flippedRef.current = flipped;
  }, [flipped]);

  // While flipped upside down, drain backward & count -1 sec, -2 sec, ..., -60 sec ...
  useEffect(() => {
    if (!flipped) return;
    const timer = window.setInterval(() => {
      reverseSecRef.current += 1;
      setReverseSec(reverseSecRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [flipped]);

  // Real gyroscope tilt (`gamma`) & upside-down flip detection (`beta`) + desktop pointer fallback
  useEffect(() => {
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === "number") {
        hasGyroRef.current = true;
        const clamped = Math.max(-35, Math.min(35, e.gamma));
        targetTiltRef.current = clamped * 0.72;
      }
      // Hysteresis detects intentional upside-down phone flip cleanly
      if (typeof e.beta === "number" && !manualFlipRef.current) {
        if (!flippedRef.current && Math.abs(e.beta) > 110) {
          reverseSecRef.current = 0;
          setReverseSec(0);
          setFlipped(true);
        } else if (flippedRef.current && Math.abs(e.beta) < 70) {
          reverseSecRef.current = 0;
          setReverseSec(0);
          setFlipped(false);
        }
      }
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

  // 60fps damped spring physics for 180° flip rotation, sloshing liquid, and gravity droplets
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tilt = 0;
    let tiltVel = 0;
    let flipAngle = 0;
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
      const isFlip = flippedRef.current;

      // Smoothly animate glass rotation between 0° (upright) and 180° (flipped)
      const targetFlip = isFlip ? 180 : 0;
      if (reduced) {
        flipAngle = targetFlip;
        tilt = targetTiltRef.current;
      } else {
        flipAngle += (targetFlip - flipAngle) * 0.14;
        const force = (targetTiltRef.current - tilt) * 0.085;
        tiltVel = (tiltVel + force) * 0.84;
        tilt += tiltVel;
      }

      glassGroupRef.current?.setAttribute(
        "transform",
        `rotate(${flipAngle.toFixed(2)} 32 50)`
      );

      // Progress p in [0,1]: while flipped, drain backward by reverseSecRef!
      const effectiveSec = isFlip
        ? Math.max(0, baseSecRef.current - reverseSecRef.current)
        : baseSecRef.current;
      const p = Math.min(1, Math.max(0, effectiveSec / 3600));

      // Meniscus tilt keeps liquid level with real-world gravity even when flipped 180°
      const worldTilt = isFlip ? -tilt : tilt;
      const slope = Math.tan((worldTilt * Math.PI) / 180) * 19;
      const amp = reduced ? 0 : 1.15 + Math.min(2.6, Math.abs(tiltVel) * 0.45);

      if (!isFlip) {
        // Upright: liquid collects at bottom of upper bulb (toward y=50) and bottom of lower bulb (toward y=98)
        const topSurfaceY = 48 - (1 - p) * 35; // 13 full -> 48 empty
        const botSurfaceY = 90 - p * 35;       // 90 empty -> 55 full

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
          streamRef.current.setAttribute("opacity", flowing ? "0.4" : "0");
        }
      } else {
        // Flipped 180°: local y=10 is physically BOTTOM, local y=90 is physically TOP!
        // Lower bulb (now on top) drains back toward local y=50; upper bulb (now on bottom) fills toward local y=10.
        const oldTopFill = 1 - p; // physically lower bulb filling up
        const oldBotFill = p;     // physically upper bulb draining down

        const topSurfaceY = 10 + oldTopFill * 36; // 10 empty -> 46 full (filled toward y=2)
        const botSurfaceY = 52 + oldBotFill * 36; // 52 empty -> 88 full (filled toward y=50)

        topLiquidRef.current?.setAttribute("d", makeWavePath(topSurfaceY, slope, t * 2.5 + 0.7, 2, amp));
        botLiquidRef.current?.setAttribute("d", makeWavePath(botSurfaceY, slope, t * 2.2, 50, amp));
        topHighlightRef.current?.setAttribute("d", makeMeniscus(topSurfaceY, slope, t * 2.5 + 0.7, amp));
        botHighlightRef.current?.setAttribute("d", makeMeniscus(botSurfaceY, slope, t * 2.2, amp));

        // Droplets fall downward in world space (from local neck y=50 toward local y=topSurfaceY)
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
          streamRef.current.setAttribute("opacity", flowing ? "0.4" : "0");
        }
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleToggleFlip = () => {
    // Request iOS 13+ gyroscope permission cleanly on tap if needed
    const dev = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof dev?.requestPermission === "function") {
      dev.requestPermission().catch(() => {});
    }
    manualFlipRef.current = true;
    setFlipped((prev) => {
      const next = !prev;
      reverseSecRef.current = 0;
      setReverseSec(0);
      // Allow physical gyro to resume automatically when flipped back upright
      if (!next) manualFlipRef.current = false;
      return next;
    });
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
        onClick={handleToggleFlip}
        title={
          flipped
            ? `Reversed: -${reverseSec} sec · tap or turn upright to reset`
            : `${minsElapsed}m elapsed · resets in ${minsLeft}m · tap or flip phone to reverse`
        }
        aria-label={
          flipped
            ? `Flipped hourglass reversing time: minus ${reverseSec} seconds. Tap to turn upright.`
            : `Hourly liquid hourglass: ${minsElapsed} minutes elapsed, ${minsLeft} minutes until reset. Tap or flip device to reverse.`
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
            {/* Glass cavity backdrops */}
            <path d="M 14 11 H 50 C 50 28 40 39 34 48 H 30 C 24 39 14 28 14 11 Z" fill={glassFill} />
            <path d="M 30 52 H 34 C 40 61 50 72 50 89 H 14 C 14 72 24 61 30 52 Z" fill={glassFill} />

            {/* Falling stream & droplets shared at neck axis */}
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

            {/* Upper bulb liquid */}
            <g clipPath={`url(#${topClipId})`}>
              <path ref={topLiquidRef} fill={accent} fillOpacity="0.86" />
              <path ref={topHighlightRef} fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" />
            </g>

            {/* Lower bulb liquid */}
            <g clipPath={`url(#${botClipId})`}>
              <path ref={botLiquidRef} fill={accent} fillOpacity="0.9" />
              <path ref={botHighlightRef} fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" />
            </g>

            {/* Specular curved glass highlights */}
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

            {/* Neck ring */}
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
            <rect x="9" y="5.5" width="46" height="5.5" rx="2.75" fill={capFill} fillOpacity="0.76" />
            <rect x="9" y="89" width="46" height="5.5" rx="2.75" fill={capFill} fillOpacity="0.76" />
          </g>
        </svg>
      </button>

      {/* Live negative countdown readout when flipped, or subtle interactive hint */}
      <span
        className="text-[0.75rem] font-semibold tabular-nums whitespace-nowrap leading-none"
        style={{ color: flipped ? accent : muted }}
      >
        {flipped ? `-${reverseSec} sec` : "Tap / flip"}
      </span>
    </div>
  );
}
