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

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

function parseHourSeconds(timeLabel: string): number {
  const parts = timeLabel.split(":").map(Number);
  const mins = Number.isFinite(parts[1]) ? Math.min(59, Math.max(0, parts[1])) : 0;
  const secs = Number.isFinite(parts[2]) ? Math.min(59, Math.max(0, parts[2])) : 0;
  return mins * 60 + secs;
}

/**
 * Conical volume-to-height helpers so total visible water (top + bottom)
 * always appears constant as minutes pass across the hour.
 */
function volumeToHeightFromNeck(v: number): number {
  return Math.pow(Math.min(1, Math.max(0, v)), 1 / 1.62);
}

function volumeToHeightFromBase(v: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 1 / 1.62);
}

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
 * Lively, watery, opaque-black liquid hourglass:
 * - High-sensitivity gyro calibration: a small phone/mouse tilt produces a bold dramatic slant.
 * - Real multi-node coupled water wave simulation: sloshes, overshoots, bounces off glass walls,
 *   and flicks micro splash droplets when jolted or tilted quickly (NOT honey!).
 * - Glass NEVER rotates on screen — only the water, waves, splashes, and single teardrop move.
 * - Conserved constant volume draining minute-by-minute (resets every hour at :00:00).
 * - When physically flipped upside down, water smoothly inverts to the opposite wall, drops fall
 *   toward Earth, and time counts `-1 sec`, `-2 sec`, ... underneath.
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
  const splashRefs = useRef<(SVGCircleElement | null)[]>([null, null, null, null, null, null]);

  const baseSecRef = useRef(0);
  const reversedRef = useRef(false);
  const reverseSecRef = useRef(0);
  const targetTiltRef = useRef(0);
  const impulseRef = useRef(0);
  const hasRealGyroRef = useRef(false);

  useEffect(() => {
    baseSecRef.current = parseHourSeconds(timeLabel);
  }, [timeLabel]);

  // Negative countdown (-1 sec, -2 sec, ...) while physically flipped upside down
  useEffect(() => {
    if (!isReversed) return;
    const timer = window.setInterval(() => {
      reverseSecRef.current += 1;
      setReverseSec(reverseSecRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isReversed]);

  // High-sensitivity gyro sensor + always-responsive mouse velocity on laptops/PCs
  useEffect(() => {
    let smoothGamma = 0;
    let prevGamma = 0;
    let smoothBeta = 45;
    let pendingFlip: boolean | null = null;
    let pendingSince = 0;
    let prevMouseX: number | null = null;
    let permissionAsked = false;

    const commitFlip = (next: boolean) => {
      if (reversedRef.current !== next) {
        reversedRef.current = next;
        reverseSecRef.current = 0;
        setReverseSec(0);
        setIsReversed(next);
        // Big watery splash impulse when flipped
        impulseRef.current += next ? 10 : -10;
      }
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === "number" && Math.abs(e.gamma) > 0.05) {
        hasRealGyroRef.current = true;
      }

      if (typeof e.gamma === "number" && hasRealGyroRef.current) {
        // High sensitivity: a gentle ±15° tilt pushes the water close to full ±34° slant!
        const rawG = Math.max(-45, Math.min(45, e.gamma));
        smoothGamma += (rawG - smoothGamma) * 0.36;
        const cleanG = Math.abs(smoothGamma) < 0.7 ? 0 : smoothGamma;
        targetTiltRef.current = Math.max(-36, Math.min(36, cleanG * 1.9));

        const dGamma = rawG - prevGamma;
        prevGamma = rawG;
        if (Math.abs(dGamma) > 0.8) {
          impulseRef.current += Math.max(-12, Math.min(12, dGamma * 0.85));
        }
      }

      if (typeof e.beta === "number" && hasRealGyroRef.current) {
        smoothBeta += (e.beta - smoothBeta) * 0.16;

        let desired: boolean | null = null;
        if (smoothBeta < -42 || Math.abs(smoothBeta) > 132) {
          desired = true;
        } else if (smoothBeta > 15 && smoothBeta < 98) {
          desired = false;
        }

        if (desired !== null && desired !== reversedRef.current) {
          const now = performance.now();
          if (pendingFlip !== desired) {
            pendingFlip = desired;
            pendingSince = now;
          } else if (now - pendingSince >= 480) {
            commitFlip(desired);
            pendingFlip = null;
          }
        } else {
          pendingFlip = null;
        }
      }
    };

    // Silent one-time iOS 13+ permission request on first touch/click anywhere on the page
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

    // Always responsive mouse tilt + velocity splash impulse on desktop/laptops
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      // High-sensitivity slant: small cursor drift gives strong dramatic tilt
      targetTiltRef.current = Math.max(-34, Math.min(34, nx * 68));

      if (prevMouseX !== null) {
        const vx = e.clientX - prevMouseX;
        if (Math.abs(vx) > 2) {
          impulseRef.current += Math.max(-10, Math.min(10, vx * 0.24));
        }
      }
      prevMouseX = e.clientX;
    };

    const onLeave = () => {
      prevMouseX = null;
      if (!hasRealGyroRef.current) targetTiltRef.current = 0;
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

  // Lively 60fps coupled water wave physics + splash droplets
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let tilt = 0;
    let tiltVel = 0;
    let gravBlend = 0;
    let rafId = 0;
    const start = performance.now();

    // 7-node 1D spring-coupled surface wave heights & velocities for real splashy water!
    const N = 7;
    const waveH = new Float32Array(N);
    const waveV = new Float32Array(N);

    // 6 reusable micro splash droplets (3 top bulb, 3 bottom bulb)
    const splashes: SplashParticle[] = Array.from({ length: 6 }, () => ({
      x: 32,
      y: 30,
      vx: 0,
      vy: 0,
      r: 1.4,
      life: 0,
    }));
    let splashCooldown = 0;

    const bulbH = 38;
    const dropCycleSec = 1.8;

    const buildSurface = (
      surfaceY: number,
      slope: number,
      phase: number,
      ampBase: number,
      sign: number
    ): { fillPath: string; meniscusPath: string; fillEndY: number } => {
      const xs = [6, 15, 24, 32, 40, 49, 58];
      const ys = xs.map((_, i) => {
        const u = (i / (N - 1)) * 2 - 1; // -1 .. +1
        const ripple =
          Math.sin(phase * 3.1 + i * 1.15) * ampBase +
          Math.cos(phase * 4.4 - i * 0.9) * (ampBase * 0.5);
        return surfaceY + u * slope + waveH[i] * sign + ripple;
      });

      let m = `M 2 ${ys[0].toFixed(2)}`;
      for (let i = 0; i < N - 1; i++) {
        const midX = (xs[i] + xs[i + 1]) / 2;
        const midY = (ys[i] + ys[i + 1]) / 2;
        m += ` Q ${xs[i].toFixed(1)} ${ys[i].toFixed(2)} ${midX.toFixed(1)} ${midY.toFixed(2)}`;
      }
      m += ` L 62 ${ys[N - 1].toFixed(2)}`;

      const fillEndY = sign >= 0 ? 50 : 98;
      return {
        fillPath: `${m} L 62 ${fillEndY} L 2 ${fillEndY} Z`,
        meniscusPath: m,
        fillEndY,
      };
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const reversed = reversedRef.current;

      // Consume pending kinetic impulse from fast tilts / mouse flicks
      const imp = impulseRef.current;
      impulseRef.current *= 0.55;

      if (reduced) {
        tilt = targetTiltRef.current;
        gravBlend = reversed ? 1 : 0;
      } else {
        // Light, snappy water tilt spring: fast response, lively overshoot & wobble!
        const force = (targetTiltRef.current - tilt) * 0.145 + imp * 0.25;
        tiltVel = (tiltVel + force) * 0.9;
        tilt += tiltVel;
        tilt = Math.max(-44, Math.min(44, tilt));

        // Inject real slosh waves into the coupled 1D water surface nodes
        const wallPush = (tiltVel * 0.55 + imp * 0.35);
        waveV[0] -= wallPush;
        waveV[1] -= wallPush * 0.55;
        waveV[N - 2] += wallPush * 0.55;
        waveV[N - 1] += wallPush;

        // Solve coupled spring wave propagation (light water damping = bouncy waves!)
        const nextV = new Float32Array(N);
        for (let i = 0; i < N; i++) {
          const left = i > 0 ? waveH[i - 1] : waveH[i];
          const right = i < N - 1 ? waveH[i + 1] : waveH[i];
          const restoring = -waveH[i] * 0.19;
          const coupling = (left + right - 2 * waveH[i]) * 0.26;
          nextV[i] = (waveV[i] + restoring + coupling) * 0.92;
        }
        for (let i = 0; i < N; i++) {
          waveV[i] = Math.max(-14, Math.min(14, nextV[i]));
          waveH[i] = Math.max(-9.5, Math.min(9.5, waveH[i] + waveV[i]));
        }

        const targetG = reversed ? 1 : 0;
        gravBlend += (targetG - gravBlend) * 0.11;
      }

      const effectiveSec = reversed
        ? Math.max(0, baseSecRef.current - reverseSecRef.current)
        : baseSecRef.current;

      // Constant conserved volume: vTop + vBot ALWAYS equals 1.00
      const vBot = Math.min(0.98, Math.max(0.02, effectiveSec / 3600));
      const vTop = 1 - vBot;

      const worldTilt = reversed ? -tilt : tilt;
      const slope = Math.tan((worldTilt * Math.PI) / 180) * 20;
      const ampBase = reduced ? 0 : 1.05 + Math.min(2.4, Math.abs(tiltVel) * 0.35);

      const upTopY = 48 - volumeToHeightFromNeck(vTop) * bulbH;
      const upBotY = 90 - volumeToHeightFromBase(vBot) * bulbH;
      const invTopY = 10 + volumeToHeightFromBase(vTop) * bulbH;
      const invBotY = 52 + volumeToHeightFromNeck(vBot) * bulbH;

      const isMostlyInverted = gravBlend >= 0.5;
      const topSurfaceY = upTopY + (invTopY - upTopY) * gravBlend;
      const botSurfaceY = upBotY + (invBotY - upBotY) * gravBlend;

      const topSurf = buildSurface(topSurfaceY, slope, t, ampBase, 1);
      const botSurf = buildSurface(botSurfaceY, slope, t + 1.2, ampBase, 0.9);

      if (!isMostlyInverted) {
        topLiquidRef.current?.setAttribute("d", topSurf.fillPath);
        botLiquidRef.current?.setAttribute("d", botSurf.fillPath);
      } else {
        // Fill toward top wall (y=2) and neck (y=50) when flipped upside down
        topLiquidRef.current?.setAttribute(
          "d",
          `${topSurf.meniscusPath} L 62 2 L 2 2 Z`
        );
        botLiquidRef.current?.setAttribute(
          "d",
          `${botSurf.meniscusPath} L 62 50 L 2 50 Z`
        );
      }

      topMeniscusRef.current?.setAttribute("d", topSurf.meniscusPath);
      botMeniscusRef.current?.setAttribute("d", botSurf.meniscusPath);

      // Spawn tiny water splash droplets when slosh energy spikes!
      const energy = Math.abs(tiltVel) + Math.abs(imp) * 0.5;
      splashCooldown = Math.max(0, splashCooldown - 1);
      if (!reduced && energy > 2.2 && splashCooldown === 0) {
        splashCooldown = 6;
        const gravDir = isMostlyInverted ? -1 : 1;
        const baseY = isMostlyInverted ? topSurfaceY : botSurfaceY;
        const side = (tiltVel + imp) >= 0 ? 1 : -1;
        for (let i = 0; i < splashes.length; i++) {
          if (splashes[i].life <= 0) {
            splashes[i] = {
              x: 32 + side * (4 + Math.random() * 10),
              y: baseY - gravDir * 1.5,
              vx: -side * (0.4 + Math.random() * 1.2),
              vy: -gravDir * (1.2 + Math.random() * 1.6),
              r: 1.0 + Math.random() * 1.15,
              life: 1.0,
            };
            if (Math.random() > 0.45) break;
          }
        }
      }

      // Advance splash particles with gravity
      const gAcc = isMostlyInverted ? -0.14 : 0.14;
      for (let i = 0; i < splashes.length; i++) {
        const sp = splashes[i];
        const el = splashRefs.current[i];
        if (!el) continue;
        if (sp.life <= 0) {
          el.setAttribute("opacity", "0");
          continue;
        }
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += gAcc;
        sp.life -= 0.045;
        // Keep neatly inside bulb bounds
        if (sp.x < 16 || sp.x > 48 || sp.y < 12 || sp.y > 88) {
          sp.life = 0;
        }
        el.setAttribute("cx", sp.x.toFixed(2));
        el.setAttribute("cy", sp.y.toFixed(2));
        el.setAttribute("r", sp.r.toFixed(2));
        el.setAttribute("opacity", Math.max(0, sp.life).toFixed(2));
      }

      // Single sculpted falling teardrop (NO continuous stream line!)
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

          if (phase < 0.34) {
            const grow = phase / 0.34;
            const radius = 0.8 + grow * 1.95;
            const cy = startY + dir * grow * 1.2;
            dropRef.current.setAttribute("d", makeTeardropPath(32, cy, radius, dir));
            dropRef.current.setAttribute("opacity", "1");
          } else {
            const u = (phase - 0.34) / 0.66;
            const cy = startY + dir * 1.2 + span * (u * u);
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

  // Solid opaque black liquid — razor-sharp against frosted glass in BOTH light and dark themes
  const liquidColor = "#0C0E10";
  const glassFill = isDark ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.68)";
  const glassStroke = isDark ? "rgba(255,255,255,0.52)" : "rgba(12,14,16,0.34)";
  const capFill = isDark ? "rgba(255,255,255,0.46)" : ink;
  const meniscusStroke = "rgba(255,255,255,0.55)";

  return (
    <div
      role="img"
      aria-label={
        isReversed
          ? `Reversed liquid hourglass: minus ${reverseSec} seconds`
          : `Hourly black water hourglass: ${minsElapsed} minutes elapsed, ${minsLeft} minutes until reset`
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

          {/* Upper bulb — lively opaque black water */}
          <g clipPath={`url(#${topClipId})`}>
            <path ref={topLiquidRef} fill={liquidColor} fillOpacity="1" />
            <path ref={topMeniscusRef} fill="none" stroke={meniscusStroke} strokeWidth="1.2" />
          </g>

          {/* Lower bulb — lively opaque black water */}
          <g clipPath={`url(#${botClipId})`}>
            <path ref={botLiquidRef} fill={liquidColor} fillOpacity="1" />
            <path ref={botMeniscusRef} fill="none" stroke={meniscusStroke} strokeWidth="1.2" />
          </g>

          {/* Micro splash droplets flying off wave crests on quick tilts/flicks */}
          {Array.from({ length: 6 }, (_, i) => (
            <circle
              key={i}
              ref={(el) => {
                splashRefs.current[i] = el;
              }}
              fill={liquidColor}
              opacity="0"
            />
          ))}

          {/* Single realistic falling teardrop */}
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
