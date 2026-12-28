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
    <header className={`site-header${hidden && !menuOpen ? " is-hidden" : ""}`}>
      <div className="site-container site-header-inner">
        <nav
          aria-label="Primary"
          className={`site-nav${scrolled ? " is-scrolled" : ""}`}
        >
          {/* Left: Clean editorial wordmark (no star/asterisk logo) */}
          <Link href="/" className="site-brand">
            <span>{PORTFOLIO.name}</span>
          </Link>

          {/* Centre: Active-tracked navigation links (lg+ prevents tablet crowding) */}
          <ul className="site-nav-links">
            {PORTFOLIO.nav.map((item) => {
              const isActive = activeHash === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive ? "location" : undefined}
                    className={`site-nav-link${isActive ? " is-active" : ""}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right: Theme icon + Mobile/Tablet menu button */}
          <div className="site-nav-actions">
            <button
              type="button"
              onClick={onThemeClick}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="site-icon-btn liquid-glass"
            >
              {theme === "dark" ? (
                <Sun className="icon-md" aria-hidden="true" />
              ) : (
                <Moon className="icon-md" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="site-icon-btn site-menu-btn liquid-glass"
            >
              {menuOpen ? (
                <X className="icon-md" aria-hidden="true" />
              ) : (
                <Menu className="icon-md" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile & Tablet Menu */}
        {menuOpen ? (
          <div className="site-mobile-menu liquid-glass">
            {PORTFOLIO.nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="site-mobile-link"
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
