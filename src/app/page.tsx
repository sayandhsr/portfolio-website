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
      <section id="top" className="site-container hero-section">
        {/* Top Row: Text (cols 1-6) | Matched Status & Today Boxes (cols 7-12) */}
        <div className="bento-grid items-start">
          <div className="span-12 lg-span-6 hero-copy">
            <h1 data-hero-stagger className="hero-greeting">
              {PORTFOLIO.hero.greeting}
            </h1>
            <p data-hero-stagger className="hero-role">
              {PORTFOLIO.hero.role}
            </p>
            <p data-hero-stagger className="hero-intro">
              {PORTFOLIO.hero.intro}
            </p>
            <div data-hero-stagger className="hero-actions">
              <a
                href="#work"
                data-magnetic
                data-track="hero-view-work"
                className="btn-primary"
              >
                <span>{PORTFOLIO.hero.primaryCta}</span>
                <ArrowRight className="icon-sm" aria-hidden="true" />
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
          <div data-hero-stagger className="span-12 lg-span-6 hero-boxes">
            {/* Currently Status Box */}
            <aside
              aria-label="Current availability status"
              data-tilt
              className="status-card card-glare liquid-card liquid-sheen"
            >
              <div>
                <span className="status-badge">
                  <span>{PORTFOLIO.hero.statusLabel}</span>
                </span>
              </div>

              <div className="status-body">
                <p className="t-h3">{PORTFOLIO.hero.statusTitle}</p>
                <p className="t-small tone-muted">{PORTFOLIO.hero.statusLine}</p>
                <div>
                  <a
                    href="#contact"
                    data-track="status-box-contact"
                    className="status-cta"
                  >
                    <span>{PORTFOLIO.hero.statusCta}</span>
                    <ArrowRight className="icon-xs" aria-hidden="true" />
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
            className="hero-visual span-8 card-glare liquid-card"
          >
            <div data-parallax="hero" className="hero-art-layer">
              <Image
                src="/images/hero-light.jpg"
                alt="Sculptural mocha glass waves and glossy spheres in soft studio light"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="hero-art-light art-ambient-a object-cover"
              />
              <Image
                src="/images/hero-dark.jpg"
                alt="Sculptural obsidian ribbed glass folds and dark spheres with acid lime rim lighting"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 66vw"
                className="hero-art-dark art-ambient-a object-cover"
              />
            </div>
          </div>

          <div
            data-tilt
            className="hero-accent span-4 card-glare liquid-sheen card-base card-accent"
          >
            <p className="t-h2 hero-accent-text">
              {PORTFOLIO.hero.accentTitle}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Focus — "What I work on" */}
      <section className="site-section">
        <div className="site-container">
          <h2 className="t-h2 sec-heading-gap" data-reveal="up">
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
                  className={`focus-card card-glare span-4 card-base ${toneClass}`}
                >
                  <div className="focus-num-wrap">
                    <span className="focus-num">{item.num}</span>
                    <span className="focus-rule" aria-hidden="true" />
                  </div>
                  <div className="focus-text">
                    <h3 className="t-h3">{item.title}</h3>
                    <p className="t-body tone-muted">{item.body}</p>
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
          <h2 className="t-h2 sec-heading-gap" data-reveal="up">
            {PORTFOLIO.work.heading}
          </h2>

          <div className="project-grid bento-grid">
            {PORTFOLIO.projects.map((project, idx) => {
              const spanClass =
                idx === 0 || idx === 3
                  ? "span-8"
                  : idx === 1 || idx === 2
                    ? "span-4"
                    : "span-6";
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
      <div aria-hidden="true" className="marquee-wrap">
        <div data-scroll-shift className="marquee-track" style={{ alignItems: "center" }}>
          {[0, 1].map((dup) => (
            <div key={dup} className="marquee-set">
              {[
                "GenAI and RAG",
                "Machine learning",
                "Deep learning",
                "Real-time cloud data",
                "Predictive modelling",
                "Power BI and analytics",
                "Python and SQL",
              ].map((phrase) => (
                <span key={`${dup}-${phrase}`} className="marquee-item">
                  <span>{phrase}</span>
                  <span className="marquee-dot" />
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
              className="about-media span-12 md-span-3 lg-span-5 card-glare"
            >
              <div data-parallax="about" className="hero-art-layer">
                <Image
                  src="/images/hero-light.jpg"
                  alt="Abstract mocha and lavender glass composition"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="hero-art-light art-ambient-b object-cover"
                />
                <Image
                  src="/images/hero-dark.jpg"
                  alt="Abstract obsidian and acid lime glass composition"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="hero-art-dark art-ambient-b object-cover"
                />
              </div>
            </div>

            <div
              data-reveal="up"
              data-tilt
              className="about-copy span-12 md-span-3 lg-span-7 card-glare liquid-card card-base card-soft"
            >
              <h2 className="t-h2">{PORTFOLIO.about.heading}</h2>
              <p className="t-h3 about-lead">
                {PORTFOLIO.about.lead}
              </p>
              <div className="stack-md">
                {PORTFOLIO.about.paragraphs.map((para) => (
                  <p key={para.slice(0, 24)} className="t-body-lg">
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
          <h2 className="t-h2 sec-heading-gap" data-reveal="up">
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
              const spanClass =
                group.span === "lg:col-span-12"
                  ? "span-12"
                  : "span-12 md-span-3 lg-span-4";
              return (
                <div
                  key={group.title}
                  data-reveal="up"
                  className={`skill-card ${spanClass} card-base ${toneClass}`}
                >
                  <h3 className="t-h3">{group.title}</h3>
                  <div className="pill-group">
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
          <h2 className="t-h2 sec-heading-gap" data-reveal="up">
            {PORTFOLIO.experience.heading}
          </h2>

          <div className="stack-md">
            {PORTFOLIO.experience.entries.map((entry) => (
              <div
                key={`${entry.label}-${entry.title}`}
                data-reveal="up"
                className="card-base card-neutral timeline-row"
              >
                <span className="timeline-label">{entry.label}</span>
                <div className="timeline-main stack-xs">
                  <h3 className="t-h3">{entry.title}</h3>
                  <p className="t-body tone-muted">{entry.detail}</p>
                </div>
                <div className="timeline-action">
                  {entry.certificateUrl ? (
                    <a
                      href={entry.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-track={`exp-cert-${entry.label.toLowerCase().replace(/\s+/g, "-")}`}
                      className="btn-secondary"
                    >
                      <span>View certificate</span>
                      <ArrowUpRight className="icon-sm" aria-hidden="true" />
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
          <h2 className="t-h2 sec-heading-gap" data-reveal="up">
            {PORTFOLIO.education.heading}
          </h2>

          <div className="stack-md">
            {PORTFOLIO.education.entries.map((entry) => (
              <div
                key={entry.title}
                data-reveal="up"
                className="card-base card-soft timeline-row"
              >
                <span className="timeline-label">{entry.label}</span>
                <div className="timeline-main wide stack-xs">
                  <h3 className="t-h3">{entry.title}</h3>
                  <p className="t-body tone-muted">{entry.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Certifications and badges */}
      <section id="certifications" className="site-section">
        <div className="site-container stack-xl">
          <h2 className="t-h2" data-reveal="up">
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
                className={`badge-card card-glare span-3 card-base ${idx % 2 === 0 ? "card-neutral" : "card-soft"}`}
              >
                <div className="stack-md">
                  <div className="row-between">
                    <span className="badge-issuer">{badge.issuer}</span>
                    <span className="t-small tone-muted tabular-nums">{badge.date}</span>
                  </div>

                  {/* Real transparent IBM / Google Credly badge emblem with soft floating motion */}
                  <div className="badge-logo-wrap">
                    <div className={`badge-float-${idx}`}>
                      <Image
                        src={badge.logo}
                        alt={`${badge.issuer} badge — ${badge.title}`}
                        width={112}
                        height={112}
                        className="badge-logo-img"
                      />
                    </div>
                  </div>

                  <h3 className="badge-title">{badge.title}</h3>
                </div>

                <div className="pill-group">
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
              className="badge-card card-glare liquid-sheen span-3 card-base card-inverse"
            >
              <div className="stack-sm">
                <p className="t-small tone-muted">Credly account</p>
                <p className="badge-more-num">+20 more</p>
                <p className="t-small tone-muted">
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
                  <ArrowUpRight className="icon-sm" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Top 4 Certifications + Others (Drive) */}
          <div className="stack-md">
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
                  className={`cert-card card-glare span-6 card-base ${idx === 1 || idx === 2 ? "card-neutral-2" : "card-neutral"}`}
                >
                  <div className="stack-xs">
                    <h3 className="t-h3">{cert.title}</h3>
                    <p className="t-small tone-muted">{cert.issuer}</p>
                  </div>
                  <ArrowUpRight className="icon-lg link-icon" aria-hidden="true" />
                </a>
              ))}
            </div>

            <div className="row-wrap">
              <a
                href={LINKS.certificationsDrive}
                target="_blank"
                rel="noopener noreferrer"
                data-track="certs-others-drive"
                className="btn-primary"
              >
                <span>Others — view all certifications</span>
                <ArrowUpRight className="icon-sm" aria-hidden="true" />
              </a>
              <a
                href={LINKS.mainDrive}
                target="_blank"
                rel="noopener noreferrer"
                data-track="certs-main-drive"
                className="btn-secondary"
              >
                <span>Open Drive archive</span>
                <ArrowUpRight className="icon-sm" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Achievements and others — free-standing infinite slideshow + confirmed entries */}
      <section id="achievements" className="site-section stack-xl">
        <div className="site-container">
          <h2 className="t-h2" data-reveal="up">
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
                  className={`achievement-card span-4 card-base ${idx % 2 === 0 ? "card-neutral" : "card-soft"}`}
                >
                  <div className="row-between">
                    <span className="pill-tag">{item.category}</span>
                    {item.year ? (
                      <span className="t-small tone-muted tabular-nums">
                        {item.year}
                      </span>
                    ) : null}
                  </div>
                  <div className="stack-xs">
                    <h3 className="t-h3">{item.title}</h3>
                    <p className="t-small tone-muted" style={{ fontWeight: 500 }}>{item.issuer}</p>
                    <p className="t-body tone-muted">{item.contribution}</p>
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
