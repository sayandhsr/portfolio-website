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
      className={`project-card card-glare ${spanClass} card-base ${toneClass}`}
    >
      {/* Stretched link making the whole card open its case study */}
      <Link
        href={`/work/${project.slug}`}
        aria-label={`Open case study for ${project.title}`}
        className="project-stretched-link"
      />

      <div
        data-cover-reveal
        className="project-cover cover-sheen"
      >
        <div data-cover-parallax className="hero-art-layer">
          <Image
            src={project.cover}
            alt={project.coverAlt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 55vw"
            className="project-cover-img art-ambient-a object-cover"
          />
        </div>
      </div>

      <div className="project-body">
        <div className="stack-sm">
          <h3 className="t-h3">{project.title}</h3>
          <p className="t-body tone-muted">{project.summary}</p>
        </div>

        <div className="project-footer">
          <div className="pill-group">
            {project.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="pill-tag">
                {tag}
              </span>
            ))}
          </div>

          <div className="project-links">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="project-action-link"
            >
              <span>{PORTFOLIO.work.codeLabel}</span>
              <ArrowUpRight className="icon-sm" aria-hidden="true" />
            </a>

            {project.demoUrl ? (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="project-action-link"
              >
                <span>{PORTFOLIO.work.demoLabel}</span>
                <ArrowUpRight className="icon-sm" aria-hidden="true" />
              </a>
            ) : null}

            <Link
              href={`/work/${project.slug}`}
              className="project-action-link plain"
            >
              <span>{PORTFOLIO.work.cta}</span>
              <ArrowUpRight className="icon-sm" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
