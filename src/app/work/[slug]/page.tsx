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
    <article className="site-container case-page">
      <div>
        <Link href="/#work" className="case-back-link">
          <ArrowLeft className="icon-sm" aria-hidden="true" />
          <span>{PORTFOLIO.caseStudy.backLabel}</span>
        </Link>
      </div>

      <header className="stack-lg">
        <div className="pill-group">
          {project.tags.map((tag) => (
            <span key={tag} className="pill-tag">
              {tag}
            </span>
          ))}
        </div>

        <h1 className="t-display" style={{ margin: 0 }}>{project.title}</h1>
        <p className="t-body-lg tone-muted">{project.summary}</p>

        <div className="row-wrap">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            <span>{PORTFOLIO.caseStudy.codeLabel}</span>
            <ArrowUpRight className="icon-sm" aria-hidden="true" />
          </a>
          {project.demoUrl ? (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              <span>{PORTFOLIO.caseStudy.demoLabel}</span>
              <ArrowUpRight className="icon-sm" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </header>

      <div className="project-cover cover-sheen liquid-card" style={{ borderRadius: "1.5rem" }}>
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
            <section className="span-4 card-base card-neutral stack-sm">
              <h2 className="t-h3">{PORTFOLIO.caseStudy.problemHeading}</h2>
              <p className="t-body tone-muted">{project.problem}</p>
            </section>
          ) : null}
          {project.approach ? (
            <section className="span-4 card-base card-soft stack-sm">
              <h2 className="t-h3">{PORTFOLIO.caseStudy.approachHeading}</h2>
              <p className="t-body tone-muted">{project.approach}</p>
            </section>
          ) : null}
          {project.result ? (
            <section className="span-4 card-base card-inverse stack-sm">
              <h2 className="t-h3">{PORTFOLIO.caseStudy.resultHeading}</h2>
              <p className="t-body tone-muted">{project.result}</p>
            </section>
          ) : null}
        </div>
      ) : null}

      <Link
        href={`/work/${next.slug}`}
        className="card-base card-accent liquid-sheen case-next-card"
      >
        <div className="stack-xs" style={{ position: "relative", zIndex: 2 }}>
          <span className="t-small tone-muted">{PORTFOLIO.caseStudy.nextHeading}</span>
          <h2 className="t-h2" style={{ color: "var(--on-accent)" }}>{next.title}</h2>
        </div>
        <ArrowRight className="icon-xl" style={{ position: "relative", zIndex: 2, color: "var(--on-accent)" }} aria-hidden="true" />
      </Link>
    </article>
  );
}
