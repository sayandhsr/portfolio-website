import React from "react";
import Link from "next/link";
import { PORTFOLIO } from "@/data/portfolio";

export function Footer() {
  return (
    <footer className="site-container pt-8 pb-8 sm:pb-24">
      <div className="rounded-[24px] bg-[var(--card)] px-6 py-8 md:px-10 md:py-10 flex flex-col gap-6">
        <p
          className="font-semibold tracking-[-0.04em] leading-[0.95] text-[var(--text)] m-0"
          style={{ fontSize: "clamp(2.25rem, 7.5vw, 6rem)" }}
        >
          {PORTFOLIO.name}
        </p>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-1">
            {PORTFOLIO.nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="t-body font-medium text-[var(--muted)] hover:text-[var(--text)] min-h-[44px] inline-flex items-center"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-6 t-small tone-muted">
            <span>{PORTFOLIO.location}</span>
            <span>{PORTFOLIO.copyright}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
