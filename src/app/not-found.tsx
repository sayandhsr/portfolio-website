import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";

export default function NotFound() {
  return (
    <section className="site-container not-found-section">
      <h1 className="t-display" style={{ margin: 0 }}>{PORTFOLIO.notFound.heading}</h1>
      <p className="t-body-lg tone-muted">{PORTFOLIO.notFound.body}</p>
      <div>
        <Link href="/" className="btn-primary">
          <ArrowLeft className="icon-sm" aria-hidden="true" />
          <span>{PORTFOLIO.notFound.cta}</span>
        </Link>
      </div>
    </section>
  );
}
