import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";

export default function NotFound() {
  return (
    <section className="site-container min-h-[75svh] pt-[128px] pb-16 flex flex-col justify-center gap-6">
      <h1 className="t-display m-0">{PORTFOLIO.notFound.heading}</h1>
      <p className="t-body-lg tone-muted m-0">{PORTFOLIO.notFound.body}</p>
      <div>
        <Link href="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{PORTFOLIO.notFound.cta}</span>
        </Link>
      </div>
    </section>
  );
}
