"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import { useTheme } from "./ThemeProvider";

export function Header() {
  const { theme, toggle } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState<string>("");

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 80);
      if (y > 260 && y > lastY + 6) {
        setHidden(true);
      } else if (y < lastY - 6 || y <= 80) {
        setHidden(false);
      }
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track which section is currently visible to highlight the active nav item
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const ids = PORTFOLIO.nav
      .map((item) => item.href.replace(/^\/?#/, ""))
      .filter(Boolean);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveHash(`/#${visible[0].target.id}`);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );
    elements.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const onThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-transform duration-300 ${
        hidden && !menuOpen ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="site-container pt-1">
        <nav
          aria-label="Primary"
          className={`flex items-center justify-between h-[3.25rem] md:h-[3.5rem] transition-[background-color,padding,border-radius,backdrop-filter,box-shadow] duration-300 ${
            scrolled
              ? "px-5 rounded-full liquid-glass"
              : "px-0 bg-transparent"
          }`}
        >
          {/* Left: Clean editorial wordmark (no star/asterisk logo) */}
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] text-[var(--text)] font-semibold text-[1.0625rem] tracking-[-0.025em] shrink-0 transition-opacity hover:opacity-75"
          >
            <span>{PORTFOLIO.name}</span>
          </Link>

          {/* Centre: Active-tracked navigation links (lg+ prevents tablet crowding) */}
          <ul className="hidden lg:flex items-center gap-1 list-none m-0 p-0">
            {PORTFOLIO.nav.map((item) => {
              const isActive = activeHash === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "location" : undefined}
                    className={`inline-flex items-center min-h-[44px] px-4 rounded-full text-[0.9375rem] font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--card)] text-[var(--text)]"
                        : "text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--card)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right: Theme icon + Mobile/Tablet menu button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onThemeClick}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="inline-flex items-center justify-center h-[44px] w-[44px] rounded-full liquid-glass text-[var(--text)] hover:scale-105 active:scale-95 cursor-pointer border-0 transition-transform duration-200"
            >
              {theme === "dark" ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="lg:hidden inline-flex items-center justify-center h-[44px] w-[44px] rounded-full liquid-glass text-[var(--text)] cursor-pointer border-0"
            >
              {menuOpen ? (
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile & Tablet Menu */}
        {menuOpen ? (
          <div className="lg:hidden mt-2 rounded-[22px] liquid-glass p-3 flex flex-col gap-1">
            {PORTFOLIO.nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center min-h-[48px] px-4 rounded-[12px] text-[1.125rem] font-medium text-[var(--text)] hover:bg-[var(--card-2)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </header>
  );
}
