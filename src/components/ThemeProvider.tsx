"use client";

import React, { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const KEY = "sayandh-theme-v3";
const EVT = "sayandh-theme-v3-change";

interface ThemeCtx {
  theme: Theme;
  toggle: (origin?: { x: number; y: number }) => void;
}

const Context = createContext<ThemeCtx | null>(null);

export function useTheme() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

/**
 * Light (white) is ALWAYS the default for every first visit.
 * Never follows system dark preference. Zero flash before paint.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=window.localStorage.getItem('${KEY}');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

function readTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "light" as Theme);

  useEffect(() => {
    const current = readTheme();
    document.documentElement.setAttribute("data-theme", current);
  }, []);

  const toggle = useCallback((origin?: { x: number; y: number }) => {
    const next: Theme = readTheme() === "dark" ? "light" : "dark";
    const apply = () => {
      document.documentElement.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem(KEY, next);
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event(EVT));
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof doc.startViewTransition === "function" && !reduced && origin) {
      try {
        const vt = doc.startViewTransition(apply);
        vt.ready
          .then(() => {
            const maxR = Math.hypot(
              Math.max(origin.x, window.innerWidth - origin.x),
              Math.max(origin.y, window.innerHeight - origin.y)
            );
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${origin.x}px ${origin.y}px)`,
                  `circle(${maxR}px at ${origin.x}px ${origin.y}px)`,
                ],
              },
              {
                duration: 420,
                easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {});
      } catch {
        apply();
      }
    } else {
      apply();
    }
  }, []);

  return <Context.Provider value={{ theme, toggle }}>{children}</Context.Provider>;
}
