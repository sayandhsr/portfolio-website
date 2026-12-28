import React from "react";
import Link from "next/link";
import { PORTFOLIO } from "@/data/portfolio";

export function Footer() {
  return (
    <footer className="site-container footer-wrap">
      <div className="footer-card">
        <p className="footer-name">
          {PORTFOLIO.name}
        </p>

        <div className="footer-bottom">
          <nav aria-label="Footer" className="footer-nav">
            {PORTFOLIO.nav.map((item) => (
              <Link key={item.href} href={item.href} className="footer-link">
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="footer-meta">
            <span>{PORTFOLIO.location}</span>
            <span>{PORTFOLIO.copyright}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
