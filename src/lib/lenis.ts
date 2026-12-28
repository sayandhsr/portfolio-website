"use client";

import Lenis from "lenis";
import { ensureGsapRegistered, gsap, ScrollTrigger } from "./gsap";

let activeLenis: Lenis | null = null;

export interface LenisController {
  lenis: Lenis | null;
  destroy: () => void;
}

export function getActiveLenis(): Lenis | null {
  return activeLenis;
}

export function getHeaderOffset(): number {
  if (typeof document === "undefined") return 96;
  const header = document.querySelector("header nav");
  const height = header ? header.getBoundingClientRect().height : 72;
  return Math.ceil(height) + 24;
}

/**
 * Scrolls to a hash selector (e.g. `#contact`) through Lenis if active,
 * falling back to native smooth scrolling when Lenis is disabled (reduced motion).
 */
export function scrollToHashTarget(hash: string, immediate = false): boolean {
  if (typeof document === "undefined" || !hash || !hash.startsWith("#")) return false;
  const id = hash.slice(1);
  if (!id) return false;
  const target = document.getElementById(id);
  if (!target) return false;

  const offset = -getHeaderOffset();

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      offset,
      immediate,
      duration: immediate ? 0 : 0.9,
      force: true,
    });
  } else {
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset);
    window.scrollTo({
      top,
      behavior: immediate ? "auto" : "smooth",
    });
  }

  return true;
}

/**
 * Mounts one Lenis instance on the GSAP ticker so ScrollTrigger and smooth scroll
 * share one rAF loop with zero drift.
 */
export function initLenisOnGsapTicker(): LenisController {
  if (typeof window === "undefined") {
    return { lenis: null, destroy: () => {} };
  }

  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) {
    activeLenis = null;
    return { lenis: null, destroy: () => {} };
  }

  ensureGsapRegistered();

  const lenis = new Lenis({
    duration: 1.0,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.2,
  });

  activeLenis = lenis;
  lenis.on("scroll", ScrollTrigger.update);

  const onTick = (time: number) => {
    lenis.raf(time * 1000);
  };

  gsap.ticker.add(onTick);
  gsap.ticker.lagSmoothing(0);

  return {
    lenis,
    destroy: () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    },
  };
}
