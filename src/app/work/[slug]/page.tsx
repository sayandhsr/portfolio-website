import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { getNextProject, getProject, PORTFOLIO } from "@/data/portfolio";

export function generateStaticParams() {
  return PORTFOLIO.projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const project = getProject(slug);
  if (!project) return { title: PORTFOLIO.notFound.heading };
  return {
    title: `${project.title} — ${PORTFOLIO.name}`,
    description: project.summary,
  };
}

export default async function ProjectPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const project = getProject(slug);
  if (!project) notFound();

  const next = getNextProject(slug);

  return (
    <article className="site-container pt-[76px] md:pt-[84px] pb-14 flex flex-col gap-8 md:gap-10">
      <div>
        <Link
          href="/#work"
          className="inline-flex items-center gap-2 min-h-[44px] text-[0.9375rem] font-medium text-[var(--muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{PORTFOLIO.caseStudy.backLabel}</span>
        </Link>
      </div>

      <header className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <span key={tag} className="pill-tag">
              {tag}
            </span>
          ))}
        </div>

        <h1 className="t-display m-0">{project.title}</h1>
        <p className="t-body-lg tone-muted m-0">{project.summary}</p>

        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            <span>{PORTFOLIO.caseStudy.codeLabel}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              <span>{PORTFOLIO.caseStudy.demoLabel}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </header>

      <div className="cover-sheen relative rounded-[24px] overflow-hidden aspect-[16/9] bg-[var(--card)] liquid-card">
        <Image
          src={project.cover}
          alt={project.coverAlt}
          fill
          priority
          sizes="100vw"
          className="art-ambient-a object-cover"
        />
      </div>

      {project.problem || project.approach || project.result ? (
        <div className="bento-grid">
          {project.problem ? (
            <section className="col-span-1 md:col-span-2 lg:col-span-4 card-base card-neutral space-y-3">
              <h2 className="t-h3 m-0">{PORTFOLIO.caseStudy.problemHeading}</h2>
              <p className="t-body tone-muted m-0">{project.problem}</p>
            </section>
          ) : null}
          {project.approach ? (
            <section className="col-span-1 md:col-span-2 lg:col-span-4 card-base card-soft space-y-3">
              <h2 className="t-h3 m-0">{PORTFOLIO.caseStudy.approachHeading}</h2>
              <p className="t-body tone-muted m-0">{project.approach}</p>
            </section>
          ) : null}
          {project.result ? (
            <section className="col-span-1 md:col-span-2 lg:col-span-4 card-base card-inverse space-y-3">
              <h2 className="t-h3 m-0">{PORTFOLIO.caseStudy.resultHeading}</h2>
              <p className="t-body tone-muted m-0">{project.result}</p>
            </section>
          ) : null}
        </div>
      ) : null}

      <Link
        href={`/work/${next.slug}`}
        className="card-base card-accent liquid-sheen flex flex-col sm:flex-row sm:items-center justify-between gap-6 no-underline"
      >
        <div className="relative z-10 space-y-1">
          <span className="t-small tone-muted">{PORTFOLIO.caseStudy.nextHeading}</span>
          <h2 className="t-h2 m-0 text-[var(--on-accent)]">{next.title}</h2>
        </div>
        <ArrowRight className="relative z-10 h-7 w-7 shrink-0 text-[var(--on-accent)]" aria-hidden="true" />
      </Link>
    </article>
  );
}
