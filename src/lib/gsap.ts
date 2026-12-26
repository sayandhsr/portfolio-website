"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

let registered = false;

export function ensureGsapRegistered() {
  if (typeof window === "undefined" || registered) return gsap;
  gsap.registerPlugin(
    ScrollTrigger,
    SplitText,
    Flip,
    MotionPathPlugin,
    MorphSVGPlugin,
    DrawSVGPlugin
  );
  gsap.defaults({
    ease: "power3.out",
    duration: 0.7,
  });
  registered = true;
  return gsap;
}

export const MOTION_EASE = {
  editorial: "power3.out",
  snappy: "expo.out",
  smooth: "power2.inOut",
} as const;

export {
  gsap,
  ScrollTrigger,
  SplitText,
  Flip,
  MotionPathPlugin,
  MorphSVGPlugin,
  DrawSVGPlugin,
};
