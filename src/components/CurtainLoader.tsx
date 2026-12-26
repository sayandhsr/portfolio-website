"use client";

import React, { useEffect, useState } from "react";

const KEY = "sayandh-curtain-seen-v3";

/**
 * First-load short curtain lift (< 0.9s), once per session.
 * Never blocks SSR HTML or reduced-motion visitors.
 */
export function CurtainLoader() {
  const [phase, setPhase] = useState<"hidden" | "show" | "lift">("hidden");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    try {
      if (window.sessionStorage.getItem(KEY) === "1") return;
      window.sessionStorage.setItem(KEY, "1");
    } catch {
      return;
    }

    const t0 = window.setTimeout(() => setPhase("show"), 0);
    const t1 = window.setTimeout(() => setPhase("lift"), 280);
    const t2 = window.setTimeout(() => setPhase("hidden"), 900);

    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--inverse)] text-[var(--on-inverse)] pointer-events-none transition-transform duration-[560ms]"
      style={{
        transform: phase === "lift" ? "translateY(-100%)" : "translateY(0)",
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      <span className="text-[1.75rem] font-semibold tracking-[-0.03em]">
        Sayandh Raj
      </span>
    </div>
  );
}
