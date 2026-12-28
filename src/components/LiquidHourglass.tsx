"use client";

import React, { useEffect, useRef, useState } from "react";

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

interface Pt {
  x: number;
  y: number;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  bulb: 0 | 1;
}

function parseHourSeconds(timeLabel: string): number {
  const parts = timeLabel.split(":").map(Number);
  const mins = Number.isFinite(parts[1]) ? Math.min(59, Math.max(0, parts[1])) : 0;
  const secs = Number.isFinite(parts[2]) ? Math.min(59, Math.max(0, parts[2])) : 0;
  return mins * 60 + secs;
}

/**
 * Samples a smooth closed polygon for either the upper (0) or lower (1) hourglass bulb
 * inside a 100x160 logical canvas coordinate space (center X = 50, neck Y = 80).
 */
function buildBulbPolygon(bulb: 0 | 1): Pt[] {
  const pts: Pt[] = [];
  const halfSteps = 22;
  const neckY = bulb === 0 ? 77 : 83;
  const endY = bulb === 0 ? 15 : 145;
  const dir = bulb === 0 ? -1 : 1;
  const height = Math.abs(endY - neckY);
  const neckHalfW = 4.2;
  const bulbMaxHalfW = 34;

  // Right contour: neck -> wide flat base
  for (let i = 0; i <= halfSteps; i++) {
    const t = i / halfSteps;
    const y = neckY + dir * t * height;
    // Smooth graceful hourglass curve: narrow waist flaring smoothly to rounded shoulder
    const curve = Math.pow(Math.sin(Math.min(1, t * 1.12) * (Math.PI / 2)), 0.78);
    const halfW = neckHalfW + (bulbMaxHalfW - neckHalfW) * curve;
    pts.push({ x: 50 + halfW, y });
  }
  // Left contour: wide flat base -> neck
  for (let i = halfSteps; i >= 0; i--) {
    const t = i / halfSteps;
    const y = neckY + dir * t * height;
    const curve = Math.pow(Math.sin(Math.min(1, t * 1.12) * (Math.PI / 2)), 0.78);
    const halfW = neckHalfW + (bulbMaxHalfW - neckHalfW) * curve;
    pts.push({ x: 50 - halfW, y });
  }
  return pts;
}

function polygonArea(poly: Pt[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Clips a convex/near-convex polygon against the half-plane { p : dot(p, g) >= threshold }
 * using Sutherland-Hodgman so exact water volume works at EVERY angle 0° -> 360° (no tan(90°) blowup!).
 */
function clipHalfPlane(poly: Pt[], gx: number, gy: number, threshold: number): Pt[] {
  const out: Pt[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % n];
    const dc = curr.x * gx + curr.y * gy - threshold;
    const dn = next.x * gx + next.y * gy - threshold;
    const cIn = dc >= 0;
    const nIn = dn >= 0;

    if (cIn && nIn) {
      out.push(next);
    } else if (cIn && !nIn) {
      const denom = dc - dn;
      const t = Math.abs(denom) > 1e-6 ? dc / denom : 0;
      out.push({ x: curr.x + (next.x - curr.x) * t, y: curr.y + (next.y - curr.y) * t });
    } else if (!cIn && nIn) {
      const denom = dc - dn;
      const t = Math.abs(denom) > 1e-6 ? dc / denom : 0;
      out.push({ x: curr.x + (next.x - curr.x) * t, y: curr.y + (next.y - curr.y) * t });
      out.push(next);
    }
  }
  return out;
}

/**
 * Binary searches the exact signed level along gravity vector `(gx, gy)` where
 * the submerged bulb area equals `volumeFraction * totalArea`.
 */
function findWaterLevel(
  poly: Pt[],
  totalArea: number,
  gx: number,
  gy: number,
  volumeFraction: number
): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const proj = poly[i].x * gx + poly[i].y * gy;
    if (proj < lo) lo = proj;
    if (proj > hi) hi = proj;
  }
  const target = Math.min(1, Math.max(0, volumeFraction)) * totalArea;
  let a = lo;
  let b = hi;
  for (let iter = 0; iter < 15; iter++) {
    const mid = (a + b) * 0.5;
    const area = polygonArea(clipHalfPlane(poly, gx, gy, mid));
    // Higher threshold => smaller submerged region
    if (area > target) a = mid;
    else b = mid;
  }
  return (a + b) * 0.5;
}

/**
 * Finds the exact left/right intersection points of the flat gravity line dot(p, g) = level
 * with the bulb polygon so waves attach cleanly from glass wall to glass wall at ANY angle.
 */
function findSurfaceSpan(
  poly: Pt[],
  gx: number,
  gy: number,
  tx: number,
  ty: number,
  level: number
): { start: Pt; end: Pt } | null {
  const hits: { pt: Pt; proj: number }[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = a.x * gx + a.y * gy - level;
    const db = b.x * gx + b.y * gy - level;
    if ((da >= 0 && db < 0) || (da < 0 && db >= 0)) {
      const denom = da - db;
      const t = Math.abs(denom) > 1e-6 ? da / denom : 0;
      const pt = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      hits.push({ pt, proj: pt.x * tx + pt.y * ty });
    }
  }
  if (hits.length < 2) return null;
  hits.sort((u, v) => u.proj - v.proj);
  return { start: hits[0].pt, end: hits[hits.length - 1].pt };
}

function drawClosedPoly(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawTeardrop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  gx: number,
  gy: number
) {
  const tx = -gy;
  const ty = gx;
  const tailX = x - gx * r * 1.9;
  const tailY = y - gy * r * 1.9;
  const frontX = x + gx * r;
  const frontY = y + gy * r;
  const c1x = x - gx * r * 0.25 + tx * r * 1.05;
  const c1y = y - gy * r * 0.25 + ty * r * 1.05;
  const c2x = x + gx * r * 0.72 + tx * r * 0.92;
  const c2y = y + gy * r * 0.72 + ty * r * 0.92;
  const c3x = x + gx * r * 0.72 - tx * r * 0.92;
  const c3y = y + gy * r * 0.72 - ty * r * 0.92;
  const c4x = x - gx * r * 0.25 - tx * r * 1.05;
  const c4y = y - gy * r * 0.25 - ty * r * 1.05;

  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.bezierCurveTo(c1x, c1y, c2x, c2y, frontX, frontY);
  ctx.bezierCurveTo(c3x, c3y, c4x, c4y, tailX, tailY);
  ctx.closePath();
  ctx.fill();
}

function shortestAngleDiffDeg(from: number, to: number): number {
  let d = ((to - from + 540) % 360) - 180;
  if (d < -180) d += 360;
  return d;
}

const TOP_POLY = buildBulbPolygon(0);
const BOT_POLY = buildBulbPolygon(1);
const TOP_AREA = polygonArea(TOP_POLY);
const BOT_AREA = polygonArea(BOT_POLY);

/**
 * Full 360° real-time HiDPI Canvas 2D Water Hourglass:
 * - Stationary glass; ONLY the opaque black water, coupled waves, splash droplets,
 *   and hero falling hourglass teardrop move.
 * - True Sutherland-Hodgman half-plane gravity clip: accurate flat water level at
 *   0°, 15°, 45°, 90° sideways, and 180° upside down with ZERO tan(90°) distortion
 *   and 100% conserved liquid volume (vTop + vBot = 1.00).
 * - Low-viscosity 16-node water wave solver with wall bounce, slosh overshoot, and
 *   ballistic splash droplets on tilts, shakes, or quick mouse flicks.
 * - Always-visible hero teardrop swelling at the neck every 1.35s, accelerating along
 *   real gravity, landing with a real wave ripple + tiny crown splash.
 * - High-sensitivity gyro calibration (2.4x gain for small everyday tilts) + responsive
 *   PC mouse tilt/flick velocity. Zero tap button, zero flicker.
 */
export function LiquidHourglass({
  timeLabel,
  ink,
  muted,
  isDark,
}: LiquidHourglassProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReversed, setIsReversed] = useState(false);
  const [reverseSec, setReverseSec] = useState(0);

  const baseSecRef = useRef(0);
  const reversedRef = useRef(false);
  const reverseSecRef = useRef(0);
  const targetAngleRef = useRef(0); // continuous degrees: 0 = down, +90 = right, 180 = up, -90 = left
  const sloshKickRef = useRef(0);
  const hasRealGyroRef = useRef(false);

  const themeRef = useRef({ ink, isDark });
  useEffect(() => {
    themeRef.current = { ink, isDark };
  }, [ink, isDark]);

  useEffect(() => {
    baseSecRef.current = parseHourSeconds(timeLabel);
  }, [timeLabel]);

  // Negative countdown (-1 sec, -2 sec, ...) while physically inverted past 110°
  useEffect(() => {
    if (!isReversed) return;
    const timer = window.setInterval(() => {
      reverseSecRef.current += 1;
      setReverseSec(reverseSecRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isReversed]);

  // High-sensitivity gyro (mobile/tablet) + responsive mouse tilt/flick (laptop/PC)
  useEffect(() => {
    let permissionAsked = false;
    let prevAngle = 0;
    let prevMouseX: number | null = null;
    let prevMouseY: number | null = null;

    // 1. Hardware gyro (`deviceorientation`) mapped continuously to full 360° gravity angle!
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma !== "number" || typeof e.beta !== "number") return;
      if (Math.abs(e.gamma) < 0.05 && Math.abs(e.beta) < 0.05) return;
      hasRealGyroRef.current = true;

      // Compute real-world gravity projection onto screen (x, y) from beta & gamma (degrees)
      const bRad = (e.beta * Math.PI) / 180;
      const gRad = (e.gamma * Math.PI) / 180;
      const rawGx = Math.sin(gRad);
      const rawGy = Math.sin(bRad) * Math.cos(gRad);

      let deg = (Math.atan2(rawGx, rawGy) * 180) / Math.PI; // 0 = upright down, ±90 = side, ±180 = upside down

      // Balanced sensitivity for everyday tilts around upright / inverted
      // so small tilts read clearly without feeling overly jumpy
      if (Math.abs(deg) < 38) {
        deg = Math.max(-45, Math.min(45, deg * 1.35));
      } else if (Math.abs(deg) > 142) {
        const delta = deg > 0 ? deg - 180 : deg + 180;
        deg = (deg > 0 ? 180 : -180) + Math.max(-45, Math.min(45, delta * 1.35));
      }

      const dAng = shortestAngleDiffDeg(prevAngle, deg);
      prevAngle = deg;
      if (Math.abs(dAng) > 0.8) {
        sloshKickRef.current += Math.max(-8, Math.min(8, dAng * 0.42));
      }

      targetAngleRef.current = deg;
    };

    // 2. Silent one-time iOS 13+ sensor permission on first normal interaction anywhere on page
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

    // 3. Laptop/desktop mouse tilt calibration:
    //    - Horizontal position controls a natural slant (-44° .. +44°)
    //    - Quick horizontal flicks add a gentle, realistic ripple impulse
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5; // -0.5 .. +0.5
      const mouseAngle = Math.max(-44, Math.min(44, nx * 88));
      if (!hasRealGyroRef.current) {
        targetAngleRef.current = mouseAngle;
      }

      if (prevMouseX !== null && prevMouseY !== null) {
        const vx = e.clientX - prevMouseX;
        const vy = e.clientY - prevMouseY;
        const speed = Math.hypot(vx, vy);
        if (speed > 4) {
          sloshKickRef.current += Math.max(-7.5, Math.min(7.5, vx * 0.16));
        }
      }
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onLeave = () => {
      prevMouseX = null;
      prevMouseY = null;
      if (!hasRealGyroRef.current) targetAngleRef.current = 0;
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

  // Main 60fps HiDPI Canvas simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = 100;
    const H = 160;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 16-node low-viscosity 1D coupled water wave arrays per bulb
    const N = 16;
    const hTop = new Float32Array(N);
    const vTop = new Float32Array(N);
    const hBot = new Float32Array(N);
    const vBot = new Float32Array(N);

    const splashes: SplashDrop[] = [];
    const MAX_SPLASH = 18;

    let angleDeg = 0;
    let angleVel = 0;
    let pendingFlip: boolean | null = null;
    let pendingSince = 0;
    let dropLastCycle = -1;
    let dropImpactDone = false;
    let rafId = 0;
    const start = performance.now();
    const dropPeriod = 1.35; // rhythmic unmistakable hourglass drip every 1.35s

    const spawnSplash = (
      x: number,
      y: number,
      gx: number,
      gy: number,
      tx: number,
      ty: number,
      strength: number,
      bulb: 0 | 1,
      count: number
    ) => {
      for (let i = 0; i < count; i++) {
        if (splashes.length >= MAX_SPLASH) splashes.shift();
        const spread = (Math.random() - 0.5) * 3.2;
        const up = (1.6 + Math.random() * 2.4) * Math.min(1.8, Math.max(0.55, strength));
        splashes.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y - gy * 1.5,
          vx: tx * spread - gx * up,
          vy: ty * spread - gy * up,
          r: 1.15 + Math.random() * 1.45,
          life: 1.0,
          bulb,
        });
      }
    };

    const injectRipple = (arrV: Float32Array, normPos: number, force: number) => {
      const idx = Math.min(N - 1, Math.max(0, Math.round(normPos * (N - 1))));
      arrV[idx] += force;
      if (idx > 0) arrV[idx - 1] += force * 0.55;
      if (idx < N - 1) arrV[idx + 1] += force * 0.55;
    };

    const stepWaves = (arrH: Float32Array, arrV: Float32Array, sloshDrive: number) => {
      // Push opposite ends hard when glass tilts/jerks -> real wall-to-wall water waves!
      arrV[0] -= sloshDrive;
      arrV[1] -= sloshDrive * 0.72;
      arrV[2] -= sloshDrive * 0.38;
      arrV[N - 3] += sloshDrive * 0.38;
      arrV[N - 2] += sloshDrive * 0.72;
      arrV[N - 1] += sloshDrive;

      const tmp = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const left = i > 0 ? arrH[i - 1] : arrH[i];
        const right = i < N - 1 ? arrH[i + 1] : arrH[i];
        // Natural water: smooth restoring force and calm damping without jitter
        const restoring = -arrH[i] * 0.22;
        const spread = (left + right - 2 * arrH[i]) * 0.30;
        tmp[i] = (arrV[i] + restoring + spread) * 0.915;
      }
      for (let i = 0; i < N; i++) {
        arrV[i] = Math.max(-9, Math.min(9, tmp[i]));
        arrH[i] = Math.max(-5.5, Math.min(5.5, arrH[i] + arrV[i]));
      }
    };

    const renderBulbLiquid = (
      poly: Pt[],
      totalArea: number,
      vol: number,
      gx: number,
      gy: number,
      tx: number,
      ty: number,
      arrH: Float32Array,
      phase: number,
      bulbIdx: 0 | 1,
      liquidColor: string,
      meniscusColor: string
    ): { level: number; span: { start: Pt; end: Pt } | null } => {
      const level = findWaterLevel(poly, totalArea, gx, gy, vol);
      const span = findSurfaceSpan(poly, gx, gy, tx, ty, level);
      const baseClip = clipHalfPlane(poly, gx, gy, level);

      ctx.save();
      drawClosedPoly(ctx, poly);
      ctx.clip();

      if (span && !reduced) {
        const sx = span.end.x - span.start.x;
        const sy = span.end.y - span.start.y;
        const len = Math.hypot(sx, sy);

        if (len > 4) {
          // Draw solid opaque black water body using wave-displaced top surface + full-width submerged box
          ctx.beginPath();
          const wavePts: Pt[] = [];
          for (let i = 0; i < N; i++) {
            const u = i / (N - 1);
            const px = span.start.x + sx * u;
            const py = span.start.y + sy * u;
            const gentle =
              Math.sin(phase * 3.1 + u * 5.8) * 0.45 +
              Math.cos(phase * 4.4 - u * 4.0) * 0.25;
            const disp = arrH[i] * 0.72 + gentle;
            // Displace perpendicular to water surface (along -g = upward from surface!)
            const wx = px - gx * disp;
            const wy = py - gy * disp;
            wavePts.push({ x: wx, y: wy });
          }

          const firstW = wavePts[0];
          const lastW = wavePts[N - 1];
          // Extend cleanly beyond both glass walls along tangent (-t / +t) before plunging
          // deep along +g so even 95%-full or 5%-full tilted corners fill 100% with ZERO gaps!
          ctx.moveTo(firstW.x - tx * 120, firstW.y - ty * 120);
          ctx.lineTo(firstW.x, firstW.y);
          for (let i = 1; i < N; i++) {
            const prev = wavePts[i - 1];
            ctx.quadraticCurveTo(
              prev.x,
              prev.y,
              (prev.x + wavePts[i].x) * 0.5,
              (prev.y + wavePts[i].y) * 0.5
            );
          }
          ctx.lineTo(lastW.x, lastW.y);
          ctx.lineTo(lastW.x + tx * 120, lastW.y + ty * 120);
          ctx.lineTo(lastW.x + tx * 120 + gx * 160, lastW.y + ty * 120 + gy * 160);
          ctx.lineTo(firstW.x - tx * 120 + gx * 160, firstW.y - ty * 120 + gy * 160);
          ctx.closePath();

          ctx.fillStyle = liquidColor;
          ctx.fill();

          // Crisp glossy white meniscus specular line right along the water crest
          ctx.beginPath();
          ctx.moveTo(wavePts[0].x, wavePts[0].y);
          for (let i = 1; i < N; i++) {
            const prev = wavePts[i - 1];
            ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + wavePts[i].x) * 0.5, (prev.y + wavePts[i].y) * 0.5);
          }
          ctx.lineTo(lastW.x, lastW.y);
          ctx.strokeStyle = meniscusColor;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (baseClip.length >= 3) {
          drawClosedPoly(ctx, baseClip);
          ctx.fillStyle = liquidColor;
          ctx.fill();
        }
      } else if (baseClip.length >= 3) {
        drawClosedPoly(ctx, baseClip);
        ctx.fillStyle = liquidColor;
        ctx.fill();
      }

      // Draw splash particles belonging to this bulb
      ctx.fillStyle = liquidColor;
      for (let i = 0; i < splashes.length; i++) {
        const sp = splashes[i];
        if (sp.bulb !== bulbIdx || sp.life <= 0) continue;
        ctx.globalAlpha = Math.max(0, sp.life);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      return { level, span };
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const { ink: curInk, isDark: curDark } = themeRef.current;

      // Consume impulse from fast tilts / mouse flicks
      const kick = sloshKickRef.current;
      sloshKickRef.current *= 0.45;

      // Smooth calm angle spring wrapping cleanly through 360°
      if (reduced) {
        angleDeg = targetAngleRef.current;
      } else {
        const diff = shortestAngleDiffDeg(angleDeg, targetAngleRef.current);
        angleVel = (angleVel + diff * 0.13 + kick * 0.12) * 0.78;
        angleDeg += angleVel;
      }

      // Determine inverted state cleanly with hysteresis + 450ms debounce
      const absA = Math.abs(shortestAngleDiffDeg(0, angleDeg));
      let desiredRev: boolean | null = null;
      if (absA > 112) desiredRev = true;
      else if (absA < 75) desiredRev = false;

      if (desiredRev !== null && desiredRev !== reversedRef.current) {
        if (pendingFlip !== desiredRev) {
          pendingFlip = desiredRev;
          pendingSince = now;
        } else if (now - pendingSince >= 450) {
          reversedRef.current = desiredRev;
          reverseSecRef.current = 0;
          setReverseSec(0);
          setIsReversed(desiredRev);
          pendingFlip = null;
        }
      } else {
        pendingFlip = null;
      }

      const reversed = reversedRef.current;
      const rad = (angleDeg * Math.PI) / 180;
      const gx = Math.sin(rad); // 0 upright, +1 right, 0 inverted, -1 left
      const gy = Math.cos(rad); // +1 upright down, 0 side, -1 inverted up
      const tx = Math.cos(rad); // surface tangent unit vector
      const ty = -Math.sin(rad);

      // Update coupled calm water waves
      if (!reduced) {
        const drive = angleVel * 0.22 + kick * 0.16;
        stepWaves(hTop, vTop, drive);
        stepWaves(hBot, vBot, drive * 1.05);
      }

      // Conserved constant total liquid volume: vTopVol + vBotVol = 1.00
      const effSec = reversed
        ? Math.max(0, baseSecRef.current - reverseSecRef.current)
        : baseSecRef.current;
      const botVol = Math.min(0.95, Math.max(0.05, effSec / 3600));
      const topVol = 1 - botVol;

      const liquidColor = "#0C0E10";
      const glassFill = curDark ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.76)";
      const glassStroke = curDark ? "rgba(255,255,255,0.56)" : "rgba(12,14,16,0.34)";
      const capFill = curDark ? "rgba(255,255,255,0.48)" : curInk;
      const meniscusColor = "rgba(255,255,255,0.62)";

      ctx.clearRect(0, 0, W, H);

      // 1. Frosted glass interior cavities
      ctx.fillStyle = glassFill;
      drawClosedPoly(ctx, TOP_POLY);
      ctx.fill();
      drawClosedPoly(ctx, BOT_POLY);
      ctx.fill();

      // 2. Render opaque black water inside both bulbs at EXACT 360° gravity angle!
      const topRes = renderBulbLiquid(
        TOP_POLY, TOP_AREA, topVol, gx, gy, tx, ty, hTop, t, 0, liquidColor, meniscusColor
      );
      const botRes = renderBulbLiquid(
        BOT_POLY, BOT_AREA, botVol, gx, gy, tx, ty, hBot, t + 1.1, 1, liquidColor, meniscusColor
      );

      // 3. Emit subtle crest splash droplets on deliberate quick tilts/flicks
      const energy = Math.abs(angleVel) + Math.abs(kick) * 0.45;
      if (!reduced && energy > 5.0) {
        const strength = Math.min(1.2, energy / 9);
        if (topRes.span && Math.random() < 0.25) {
          const pick = Math.random() < 0.5 ? topRes.span.start : topRes.span.end;
          spawnSplash(pick.x * 0.7 + 50 * 0.3, pick.y, gx, gy, tx, ty, strength, 0, 1);
        }
        if (botRes.span && Math.random() < 0.32) {
          const pick = Math.random() < 0.5 ? botRes.span.start : botRes.span.end;
          spawnSplash(pick.x * 0.7 + 50 * 0.3, pick.y, gx, gy, tx, ty, strength, 1, 1);
        }
      }

      // Advance ballistic splash particles under real gravity vector (gx, gy)
      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx += gx * 0.24;
        sp.vy += gy * 0.24;
        sp.life -= 0.036;
        if (sp.life <= 0) splashes.splice(i, 1);
      }

      // 4. ALWAYS-VISIBLE HERO HOURGLASS DROPLET (drawn ABOVE cavity, never hidden by neck collar!)
      if (!reduced && Math.abs(gy) > 0.22) {
        const cycleIdx = Math.floor(t / dropPeriod);
        if (cycleIdx !== dropLastCycle) {
          dropLastCycle = cycleIdx;
          dropImpactDone = false;
        }
        const phase = (t % dropPeriod) / dropPeriod;
        const fallingDown = gy > 0; // true upright -> falls from neck into lower bulb
        const recvBulb: 0 | 1 = fallingDown ? 1 : 0;
        const recvLevel = fallingDown ? botRes.level : topRes.level;
        const neckStartX = 50;
        const neckStartY = fallingDown ? 83 : 77;
        const neckProj = neckStartX * gx + neckStartY * gy;
        const travel = Math.max(12, Math.min(54, recvLevel - neckProj));

        ctx.fillStyle = liquidColor;
        if (phase < 0.34) {
          // Plump black drop forms at the neck under surface tension
          const grow = phase / 0.34;
          const r = 1.6 + grow * 3.1;
          const cy = neckStartY + gy * grow * 3.5;
          const cx = neckStartX + gx * grow * 3.5;
          drawTeardrop(ctx, cx, cy, r, gx, gy);
        } else {
          // Crisp quadratic gravity fall straight toward the receiving water surface!
          const u = (phase - 0.34) / 0.66;
          const dist = 3.5 + travel * (u * u);
          const cx = neckStartX + gx * dist;
          const cy = neckStartY + gy * dist;
          const opacity = u > 0.9 ? (1 - u) / 0.1 : 1;
          ctx.globalAlpha = Math.max(0, opacity);
          drawTeardrop(ctx, cx, cy, 4.35, gx, gy);
          ctx.globalAlpha = 1;

          // On landing -> clean ripple impulse + subtle crown splash droplets
          if (u >= 0.88 && !dropImpactDone) {
            dropImpactDone = true;
            if (recvBulb === 1) {
              injectRipple(vBot, 0.5, 3.4);
              spawnSplash(cx, cy, gx, gy, tx, ty, 0.7, 1, 2);
            } else {
              injectRipple(vTop, 0.5, 3.4);
              spawnSplash(cx, cy, gx, gy, tx, ty, 0.7, 0, 2);
            }
          }
        }
      }

      // 5. Crisp glass outer contour + subtle curved specular highlights
      ctx.strokeStyle = glassStroke;
      ctx.lineWidth = 2.0;
      ctx.lineJoin = "round";
      drawClosedPoly(ctx, TOP_POLY);
      ctx.stroke();
      drawClosedPoly(ctx, BOT_POLY);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.68)";
      ctx.lineWidth = 2.0;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(25, 24);
      ctx.quadraticCurveTo(26, 46, 40, 68);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(25, 134);
      ctx.quadraticCurveTo(26, 114, 40, 92);
      ctx.stroke();

      // 6. Clean slim neck collar (drawn as thin outline ONLY — never hides the hero droplet!)
      ctx.fillStyle = curDark ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.5)";
      ctx.strokeStyle = glassStroke;
      ctx.lineWidth = 1.6;
      roundRectPath(ctx, 43.5, 76.8, 13, 6.4, 3);
      ctx.stroke();

      // 7. Sleek rounded top & bottom caps
      ctx.fillStyle = capFill;
      ctx.globalAlpha = 0.85;
      roundRectPath(ctx, 10, 7, 80, 8, 4);
      ctx.fill();
      roundRectPath(ctx, 10, 145, 80, 8, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (!reduced) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const minsElapsed = Math.floor(parseHourSeconds(timeLabel) / 60);
  const minsLeft = 60 - minsElapsed;

  return (
    <div
      role="img"
      aria-label={
        isReversed
          ? `Reversed water hourglass: minus ${reverseSec} seconds`
          : `Hourly black water hourglass: ${minsElapsed} minutes elapsed, ${minsLeft} minutes until reset`
      }
      className="hourglass-wrap"
    >
      <canvas
        ref={canvasRef}
        className="hourglass-canvas"
        aria-hidden="true"
      />

      {isReversed ? (
        <span
          className="hourglass-rev-label"
          style={{ color: muted }}
        >
          -{reverseSec} sec
        </span>
      ) : null}
    </div>
  );
}
