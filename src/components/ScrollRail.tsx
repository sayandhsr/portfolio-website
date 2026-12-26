"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp, ChevronUp } from "lucide-react";
import { scrollToHashTarget } from "@/lib/lenis";

interface RailChapter {
  id: string;
  label: string;
}

const HOME_CHAPTERS: RailChapter[] = [
  { id: "top", label: "Intro" },
  { id: "work", label: "Projects" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
  { id: "certifications", label: "Badges & certs" },
  { id: "achievements", label: "Achievements" },
  { id: "contact", label: "Contact" },
];

/**
 * Zero-overlap scroll navigator replacing both the native scrollbar and floating side pill:
 * 1. Ultra-thin 3px progress thread flush against the far-right viewport edge (zero overlap).
 * 2. Compact floating bottom-centre chapter dock (appears only after scrolling past the hero)
 *    with active section label, chapter jump menu, scrubbable progress bar, % readout, and top button.
 */
export function ScrollRail() {
  const pathname = usePathname() || "/";
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [activeId, setActiveId] = useState("top");
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === "/";
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdmin) return;

    const update = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      setProgress(Math.min(1, Math.max(0, y / max)));
      setVisible(y > 220);

      if (isHome) {
        if (y < 220) {
          setActiveId("top");
        } else {
          const probe = y + window.innerHeight * 0.36;
          let current = "top";
          for (const ch of HOME_CHAPTERS) {
            if (ch.id === "top") continue;
            const el = document.getElementById(ch.id);
            if (el && el.offsetTop <= probe) {
              current = ch.id;
            }
          }
          setActiveId(current);
        }
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [isHome, isAdmin]);

  const scrubToClientX = useCallback((clientX: number) => {
    const bar = barRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * max, behavior: "auto" });
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => scrubToClientX(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging, scrubToClientX]);

  if (isAdmin) return null;

  const pctNum = Math.round(progress * 100);
  const pctDisplay = `${pctNum}`.padStart(2, "0");
  const activeLabel = HOME_CHAPTERS.find((c) => c.id === activeId)?.label ?? "Reading";

  const jumpTo = (id: string) => {
    setMenuOpen(false);
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    scrollToHashTarget(`#${id}`, false);
  };

  return (
    <>
      {/* 1. Flush 3px right-edge progress thread — never overlaps any card or text */}
      <div
        aria-hidden="true"
        className="fixed top-0 bottom-0 right-0 w-[3px] z-30 pointer-events-none"
      >
        <div
          className="w-full h-full origin-top transition-transform duration-75"
          style={{
            backgroundColor: "var(--link)",
            opacity: 0.72,
            transform: `scaleY(${progress})`,
          }}
        />
      </div>

      {/* 2. Floating bottom-centre compact chapter dock (hidden on hero & mobile) */}
      <nav
        aria-label="Page scroll navigator"
        className={`hidden sm:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex-col items-center gap-2 transition-all duration-300 ${
          visible
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none"
        }`}
      >
        {/* Expandable chapter menu */}
        {menuOpen && isHome ? (
          <div className="liquid-glass flex flex-wrap items-center justify-center gap-1 p-2 rounded-[20px] max-w-[90vw]">
            {HOME_CHAPTERS.map((ch) => {
              const isAct = activeId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => jumpTo(ch.id)}
                  className="px-3 h-8 rounded-full text-[0.8125rem] font-medium border-0 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isAct ? "var(--accent)" : "transparent",
                    color: isAct ? "var(--on-accent)" : "var(--text)",
                  }}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Main sleek liquid glass pill dock */}
        <div className="liquid-glass flex items-center gap-3 h-[44px] pl-3.5 pr-2 rounded-full select-none">
          {/* Active section label / menu toggle */}
          {isHome ? (
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Toggle section jumper"
              className="inline-flex items-center gap-1.5 border-0 bg-transparent text-[var(--text)] text-[0.8125rem] font-semibold cursor-pointer whitespace-nowrap p-0"
            >
              <span>{activeLabel}</span>
              <ChevronUp
                className={`h-3.5 w-3.5 text-[var(--muted)] transition-transform duration-200 ${
                  menuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <span className="text-[0.8125rem] font-semibold text-[var(--text)] whitespace-nowrap">
              {activeLabel}
            </span>
          )}

          {/* Horizontal scrubbable progress bar */}
          <div
            ref={barRef}
            role="slider"
            aria-label="Scroll progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pctNum}
            tabIndex={0}
            onPointerDown={(e) => {
              setDragging(true);
              scrubToClientX(e.clientX);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") window.scrollBy({ top: 220, behavior: "smooth" });
              if (e.key === "ArrowLeft") window.scrollBy({ top: -220, behavior: "smooth" });
            }}
            className="relative h-5 w-28 md:w-36 flex items-center cursor-ew-resize"
          >
            <span className="w-full h-[3px] rounded-full bg-[var(--card-2)] overflow-hidden block">
              <span
                className="block h-full w-full rounded-full origin-left"
                style={{
                  backgroundColor: "var(--link)",
                  transform: `scaleX(${progress})`,
                }}
              />
            </span>
            <span
              aria-hidden="true"
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full pointer-events-none"
              style={{
                left: `${pctNum}%`,
                backgroundColor: "var(--accent)",
              }}
            />
          </div>

          <span className="text-[0.75rem] font-medium tabular-nums tone-muted w-[3ch] text-right">
            {pctDisplay}%
          </span>

          <button
            type="button"
            onClick={() => jumpTo("top")}
            aria-label="Scroll back to top"
            className="h-7 w-7 rounded-full flex items-center justify-center border-0 cursor-pointer transition-transform hover:scale-110"
            style={{
              backgroundColor: "var(--card-2)",
              color: "var(--text)",
            }}
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </>
  );
}
