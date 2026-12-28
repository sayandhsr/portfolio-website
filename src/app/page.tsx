import React from "react";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import { LINKS } from "@/content/links";
import {
  ACHIEVEMENTS,
  ACHIEVEMENTS_HEADING,
  CERTIFICATIONS_HEADING,
  TOP_BADGES,
  TOP_CERTIFICATIONS,
} from "@/content/achievements";
import { ContactSection } from "@/components/ContactSection";
import { ProjectCard } from "@/components/ProjectCard";
import { TodayBox } from "@/components/TodayBox";
import { PhotoSlideshow } from "@/components/PhotoSlideshow";

export default function HomePage() {
  return (
    <>
      {/* 1. Hero — display-independent proportions from mobile to 55-inch 4K TV */}
      <section id="top" className="site-container pt-[4.25rem] md:pt-[4.5rem] pb-6 md:pb-8 flex flex-col justify-start gap-4 md:gap-5">
        {/* Top Row: Text (cols 1-6) | Matched Status & Today Boxes (cols 7-12) */}
        <div className="bento-grid items-start gap-y-4">
          <div className="col-span-1 md:col-span-6 lg:col-span-6 flex flex-col justify-start gap-2.5 md:gap-3 min-w-0">
            <h1
              data-hero-stagger
              className="font-semibold tracking-[-0.035em] leading-[1.04] text-[var(--text)] m-0 pb-[0.06em]"
              style={{ fontSize: "clamp(2.35rem, min(5.4vw, 9vh), 5.5rem)" }}
            >
              {PORTFOLIO.hero.greeting}
            </h1>
            <p
              data-hero-stagger
              className="font-medium tracking-[-0.02em] leading-[1.15] text-[var(--link)] m-0"
              style={{ fontSize: "clamp(1.25rem, min(2.1vw, 3.4vh), 2.125rem)" }}
            >
              {PORTFOLIO.hero.role}
            </p>
            <p
              data-hero-stagger
              className="text-[var(--text)] leading-[1.55] m-0 max-w-[44ch]"
              style={{ fontSize: "clamp(1rem, min(1.25vw, 2.1vh), 1.25rem)" }}
            >
              {PORTFOLIO.hero.intro}
            </p>
            <div data-hero-stagger className="flex flex-wrap gap-3 pt-2">
              <a
                href="#work"
                data-magnetic
                data-track="hero-view-work"
                className="btn-primary"
              >
                <span>{PORTFOLIO.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={PORTFOLIO.hero.secondaryHref}
                data-track="hero-get-in-touch"
                className="btn-secondary"
              >
                <span>{PORTFOLIO.hero.secondaryCta}</span>
              </a>
            </div>
          </div>

          {/* Side-by-side Currently Status Box + Today Box (matched cards) */}
          <div
            data-hero-stagger
            className="col-span-1 md:col-span-6 lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch"
          >
            {/* Currently Status Box */}
            <aside
              aria-label="Current availability status"
              data-tilt
              className="card-glare liquid-card liquid-sheen relative w-full h-full min-h-[13.5rem] xl:min-h-[15.5rem] rounded-[1.25rem] md:rounded-[1.5rem] bg-[var(--card)] text-[var(--text)] p-5 xl:p-6 flex flex-col justify-between gap-5"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.75rem] font-semibold tracking-[0.01em] bg-[var(--card-2)] text-[var(--text)]">
                  <span>{PORTFOLIO.hero.statusLabel}</span>
                </span>
              </div>

              <div className="space-y-2">
                <p className="t-h3 m-0 text-[var(--text)]">{PORTFOLIO.hero.statusTitle}</p>
                <p className="t-small tone-muted m-0">{PORTFOLIO.hero.statusLine}</p>
                <div className="pt-1">
                  <a
                    href="#contact"
                    data-track="status-box-contact"
                    className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[var(--link)] hover:underline underline-offset-4"
                  >
                    <span>{PORTFOLIO.hero.statusCta}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </aside>

            {/* Date & Live Time Box */}
            <TodayBox />
          </div>
        </div>

        {/* Bottom Row: 3D visual card (cols 1-8) | Accent card (cols 9-12) */}
        <div data-hero-stagger className="bento-grid items-stretch">
          <div
            data-tilt
            className="card-glare liquid-card col-span-1 md:col-span-4 lg:col-span-8 relative rounded-[1rem] md:rounded-[1.5rem] overflow-hidden min-h-[13rem] sm:min-h-[16rem] lg:min-h-[clamp(18rem,32vh,34rem)] aspect-[16/9] lg:aspect-auto max-h-[60vh] bg-[var(--card)]"
          >
            <div data-parallax="hero" className="absolute inset-[-6%]">
              <Image
                src="/images/hero-light.jpg"
                alt="Sculptural mocha glass waves and glossy spheres in soft studio light"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="hero-art-light art-ambient-a object-cover pointer-events-none"
              />
              <Image
                src="/images/hero-dark.jpg"
                alt="Sculptural obsidian ribbed glass folds and dark spheres with acid lime rim lighting"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="hero-art-dark art-ambient-a object-cover pointer-events-none"
              />
            </div>
          </div>

          <div
            data-tilt
            className="card-glare liquid-sheen col-span-1 md:col-span-2 lg:col-span-4 card-base card-accent flex flex-col justify-end min-h-[11rem] md:min-h-[14rem]"
          >
            <p className="relative z-10 t-h2 text-[var(--on-accent)] m-0 font-medium leading-[1.12]">
              {PORTFOLIO.hero.accentTitle}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Focus — "What I work on" */}
      <section className="site-section">
        <div className="site-container">
          <h2 className="t-h2 mb-8 md:mb-10" data-reveal="up">
            {PORTFOLIO.focus.heading}
          </h2>

          <div className="focus-row bento-grid">
            {PORTFOLIO.focus.items.map((item) => {
              const toneClass =
                item.tone === "accent"
                  ? "card-accent"
                  : item.tone === "inverse"
                    ? "card-inverse"
                    : "card-neutral";
              return (
                <div
                  key={item.num}
                  data-reveal="up"
                  data-tilt
                  className={`focus-card card-glare col-span-1 md:col-span-2 lg:col-span-4 card-base ${toneClass} min-h-[280px] md:min-h-[340px] flex flex-col justify-between gap-10`}
                >
                  <div className="flex flex-col gap-3">
                    <span className="text-[2.25rem] md:text-[2.75rem] font-semibold tracking-[-0.03em] leading-none">
                      {item.num}
                    </span>
                    <span
                      className="h-[2px] w-10 bg-current opacity-40"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex flex-col gap-3">
                    <h3 className="t-h3 m-0">{item.title}</h3>
                    <p className="t-body tone-muted m-0">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Projects (bento 8+4, 4+8, 6+6) */}
      <section id="work" className="site-section">
        <div className="site-container">
          <h2 className="t-h2 mb-8 md:mb-10" data-reveal="up">
            {PORTFOLIO.work.heading}
          </h2>

          <div className="project-grid bento-grid">
            {PORTFOLIO.projects.map((project, idx) => {
              const spanClass =
                idx === 0 || idx === 3
                  ? "col-span-1 md:col-span-4 lg:col-span-8"
                  : idx === 1 || idx === 2
                    ? "col-span-1 md:col-span-2 lg:col-span-4"
                    : "col-span-1 md:col-span-3 lg:col-span-6";
              const toneClass =
                project.tone === "soft"
                  ? "card-soft"
                  : project.tone === "inverse"
                    ? "card-inverse"
                    : project.tone === "card2"
                      ? "card-neutral-2"
                      : "card-neutral";

              return (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  spanClass={spanClass}
                  toneClass={toneClass}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Moving discipline strip (scroll-reactive + continuous marquee, pauses on hover) */}
      <div
        aria-hidden="true"
        className="marquee-wrap w-full overflow-x-hidden py-5 md:py-7"
      >
        <div data-scroll-shift className="marquee-track items-center">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 shrink-0 pr-6">
              {[
                "GenAI and RAG",
                "Machine learning",
                "Deep learning",
                "Real-time cloud data",
                "Predictive modelling",
                "Power BI and analytics",
                "Python and SQL",
              ].map((phrase) => (
                <span
                  key={`${dup}-${phrase}`}
                  className="inline-flex items-center gap-6 text-[1.125rem] md:text-[1.375rem] font-medium tracking-[-0.015em] text-[var(--muted)] whitespace-nowrap"
                >
                  <span>{phrase}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--link)] opacity-70" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 4. About me */}
      <section id="about" className="site-section">
        <div className="site-container">
          <div className="bento-grid items-stretch">
            <div
              data-reveal="up"
              data-tilt
              className="card-glare relative col-span-1 md:col-span-3 lg:col-span-5 rounded-[16px] md:rounded-[24px] overflow-hidden min-h-[260px] bg-[var(--card-soft)]"
            >
              <div data-parallax="about" className="absolute inset-[-6%]">
                <Image
                  src="/images/hero-light.jpg"
                  alt="Abstract mocha and lavender glass composition"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="hero-art-light art-ambient-b object-cover pointer-events-none"
                />
                <Image
                  src="/images/hero-dark.jpg"
                  alt="Abstract obsidian and acid lime glass composition"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="hero-art-dark art-ambient-b object-cover pointer-events-none"
                />
              </div>
            </div>

            <div
              data-reveal="up"
              data-tilt
              className="card-glare liquid-card col-span-1 md:col-span-3 lg:col-span-7 card-base card-soft flex flex-col justify-center gap-5"
            >
              <h2 className="t-h2 m-0">{PORTFOLIO.about.heading}</h2>
              <p className="t-h3 font-medium m-0 text-[var(--link)] leading-[1.35]">
                {PORTFOLIO.about.lead}
              </p>
              <div className="space-y-4">
                {PORTFOLIO.about.paragraphs.map((para) => (
                  <p key={para.slice(0, 24)} className="t-body-lg m-0 text-[var(--text)]">
                    {para}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Skills and tools */}
      <section id="skills" className="site-section">
        <div className="site-container">
          <h2 className="t-h2 mb-8 md:mb-10" data-reveal="up">
            {PORTFOLIO.skills.heading}
          </h2>

          <div className="bento-grid">
            {PORTFOLIO.skills.groups.map((group) => {
              const toneClass =
                group.tone === "soft"
                  ? "card-soft"
                  : group.tone === "card2"
                    ? "card-neutral-2"
                    : "card-neutral";
              const tabletSpan = group.span === "lg:col-span-12" ? "md:col-span-6" : "md:col-span-3";
              return (
                <div
                  key={group.title}
                  data-reveal="up"
                  className={`col-span-1 ${tabletSpan} ${group.span} card-base ${toneClass} flex flex-col gap-5`}
                >
                  <h3 className="t-h3 m-0">{group.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((item) => (
                      <span key={item} className="pill-tag">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Experience */}
      <section id="experience" className="site-section">
        <div className="site-container">
          <h2 className="t-h2 mb-8 md:mb-10" data-reveal="up">
            {PORTFOLIO.experience.heading}
          </h2>

          <div className="flex flex-col gap-4">
            {PORTFOLIO.experience.entries.map((entry) => (
              <div
                key={`${entry.label}-${entry.title}`}
                data-reveal="up"
                className="card-base card-neutral grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
              >
                <span className="md:col-span-3 t-small font-medium tone-muted">
                  {entry.label}
                </span>
                <div className="md:col-span-6 space-y-1">
                  <h3 className="t-h3 m-0">{entry.title}</h3>
                  <p className="t-body tone-muted m-0">{entry.detail}</p>
                </div>
                <div className="md:col-span-3 flex md:justify-end">
                  {entry.certificateUrl ? (
                    <a
                      href={entry.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-track={`exp-cert-${entry.label.toLowerCase().replace(/\s+/g, "-")}`}
                      className="btn-secondary"
                    >
                      <span>View certificate</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Education */}
      <section id="education" className="site-section">
        <div className="site-container">
          <h2 className="t-h2 mb-8 md:mb-10" data-reveal="up">
            {PORTFOLIO.education.heading}
          </h2>

          <div className="flex flex-col gap-4">
            {PORTFOLIO.education.entries.map((entry) => (
              <div
                key={entry.title}
                data-reveal="up"
                className="card-base card-soft grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
              >
                <span className="md:col-span-3 t-small font-medium tone-muted">
                  {entry.label}
                </span>
                <div className="md:col-span-9 space-y-1">
                  <h3 className="t-h3 m-0">{entry.title}</h3>
                  <p className="t-body tone-muted m-0">{entry.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Certifications and badges */}
      <section id="certifications" className="site-section">
        <div className="site-container space-y-10">
          <h2 className="t-h2 m-0" data-reveal="up">
            {CERTIFICATIONS_HEADING}
          </h2>

          {/* Top 3 Credly Badges with real badge emblems + More on Credly */}
          <div className="bento-grid items-stretch">
            {TOP_BADGES.map((badge, idx) => (
              <a
                key={badge.id}
                href={badge.url}
                target="_blank"
                rel="noopener noreferrer"
                data-reveal="up"
                data-tilt
                data-track={`badge-${badge.id}`}
                className={`group card-glare col-span-1 md:col-span-3 lg:col-span-3 card-base ${idx % 2 === 0 ? "card-neutral" : "card-soft"
                  } flex flex-col justify-between gap-6 no-underline`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="t-small font-semibold text-[var(--link)]">
                      {badge.issuer}
                    </span>
                    <span className="t-small tone-muted tabular-nums">{badge.date}</span>
                  </div>

                  {/* Real transparent IBM / Google Credly badge emblem with soft floating motion */}
                  <div className="flex items-center justify-center py-2">
                    <div className={`badge-float-${idx}`}>
                      <Image
                        src={badge.logo}
                        alt={`${badge.issuer} badge — ${badge.title}`}
                        width={112}
                        height={112}
                        className="h-[clamp(5.25rem,6vw,8rem)] w-[clamp(5.25rem,6vw,8rem)] object-contain transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                      />
                    </div>
                  </div>

                  <h3 className="text-[1.125rem] xl:text-[1.35rem] leading-[1.28] font-semibold m-0">{badge.title}</h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {badge.tags.map((t) => (
                    <span key={t} className="pill-tag">
                      {t}
                    </span>
                  ))}
                </div>
              </a>
            ))}

            {/* More badges on Credly card */}
            <div
              data-reveal="up"
              data-tilt
              className="card-glare liquid-sheen col-span-1 md:col-span-3 lg:col-span-3 card-base card-inverse flex flex-col justify-between gap-6"
            >
              <div className="space-y-2">
                <p className="t-small tone-muted m-0">Credly account</p>
                <p className="text-[2rem] font-semibold tracking-[-0.03em] leading-none m-0">
                  +20 more
                </p>
                <p className="t-small tone-muted m-0 pt-1">
                  Explore all verified digital badges on Credly.
                </p>
              </div>
              <div>
                <a
                  href={LINKS.credly}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="badges-more-credly"
                  className="btn-secondary btn-on-tone"
                >
                  <span>More on Credly</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Top 4 Certifications + Others (Drive) */}
          <div className="space-y-5">
            <div className="bento-grid">
              {TOP_CERTIFICATIONS.map((cert, idx) => (
                <a
                  key={cert.id}
                  href={cert.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-reveal="up"
                  data-tilt
                  data-track={`cert-${cert.id}`}
                  className={`card-glare col-span-1 md:col-span-3 lg:col-span-6 card-base ${idx === 1 || idx === 2 ? "card-neutral-2" : "card-neutral"
                    } flex items-center justify-between gap-4 no-underline`}
                >
                  <div className="space-y-1">
                    <h3 className="t-h3 m-0">{cert.title}</h3>
                    <p className="t-small tone-muted m-0">{cert.issuer}</p>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-[var(--link)]" aria-hidden="true" />
                </a>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={LINKS.certificationsDrive}
                target="_blank"
                rel="noopener noreferrer"
                data-track="certs-others-drive"
                className="btn-primary"
              >
                <span>Others — view all certifications</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={LINKS.mainDrive}
                target="_blank"
                rel="noopener noreferrer"
                data-track="certs-main-drive"
                className="btn-secondary"
              >
                <span>Open Drive archive</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Achievements and others — free-standing infinite slideshow + confirmed entries */}
      <section id="achievements" className="site-section space-y-8 md:space-y-10">
        <div className="site-container">
          <h2 className="t-h2 m-0" data-reveal="up">
            {ACHIEVEMENTS_HEADING}
          </h2>
        </div>

        {/* Full-width slideshow directly on the page (no card, border, or frame) */}
        <PhotoSlideshow />

        {ACHIEVEMENTS.length > 0 ? (
          <div className="site-container">
            <div className="bento-grid">
              {ACHIEVEMENTS.map((item, idx) => (
                <article
                  key={item.id}
                  data-reveal="up"
                  className={`col-span-1 md:col-span-2 lg:col-span-4 card-base ${idx % 2 === 0 ? "card-neutral" : "card-soft"
                    } flex flex-col justify-between gap-4`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="pill-tag">{item.category}</span>
                    {item.year ? (
                      <span className="t-small tone-muted tabular-nums">
                        {item.year}
                      </span>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="t-h3 m-0">{item.title}</h3>
                    <p className="t-small font-medium tone-muted m-0">{item.issuer}</p>
                    <p className="t-body tone-muted m-0 pt-1">{item.contribution}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* 8. Contact */}
      <ContactSection />
    </>
  );
}
