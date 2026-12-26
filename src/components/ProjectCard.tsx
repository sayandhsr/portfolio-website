"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PORTFOLIO, type ProjectItem } from "@/data/portfolio";

interface ProjectCardProps {
  project: ProjectItem;
  spanClass: string;
  toneClass: string;
}

/**
 * Accessible clickable bento card:
 * - Clicking anywhere on the card navigates to `/work/[slug]` via a stretched link.
 * - "View code" (and "Live demo" when available) sit above it at `z-10` so they open
 *   their own target in a new tab without triggering the card link.
 */
export function ProjectCard({ project, spanClass, toneClass }: ProjectCardProps) {
  return (
    <article
      data-reveal="up"
      data-tilt
      className={`project-card card-glare relative ${spanClass} card-base ${toneClass} flex flex-col justify-between gap-6`}
    >
      {/* Stretched link making the whole card open its case study */}
      <Link
        href={`/work/${project.slug}`}
        aria-label={`Open case study for ${project.title}`}
        className="absolute inset-0 z-0 rounded-[inherit]"
      />

      <div
        data-cover-reveal
        className="cover-sheen relative rounded-[16px] overflow-hidden aspect-[16/9] bg-[var(--card-2)] pointer-events-none"
      >
        <div data-cover-parallax className="absolute inset-[-6%]">
          <Image
            src={project.cover}
            alt={project.coverAlt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 55vw"
            className="project-cover-img art-ambient-a object-cover"
          />
        </div>
      </div>

      <div className="relative z-10 flex flex-col gap-4 flex-1 justify-between pointer-events-none">
        <div className="space-y-2">
          <h3 className="t-h3 m-0">{project.title}</h3>
          <p className="t-body tone-muted m-0">{project.summary}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap gap-2">
            {project.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="pill-tag">
                {tag}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pointer-events-auto">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 min-h-[44px] text-[0.9375rem] font-medium whitespace-nowrap underline underline-offset-4 decoration-current/40 hover:decoration-current"
            >
              <span>{PORTFOLIO.work.codeLabel}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>

            {project.demoUrl ? (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 min-h-[44px] text-[0.9375rem] font-medium whitespace-nowrap underline underline-offset-4 decoration-current/40 hover:decoration-current"
              >
                <span>{PORTFOLIO.work.demoLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}

            <Link
              href={`/work/${project.slug}`}
              className="inline-flex items-center gap-1 min-h-[44px] text-[0.9375rem] font-medium whitespace-nowrap"
            >
              <span>{PORTFOLIO.work.cta}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
