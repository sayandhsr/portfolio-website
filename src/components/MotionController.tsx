"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ensureGsapRegistered, gsap, ScrollTrigger } from "@/lib/gsap";
import { initLenisOnGsapTicker, scrollToHashTarget } from "@/lib/lenis";

/**
 * Coordinates:
 * 1. One Lenis instance on the GSAP ticker (disabled on reduced motion).
 * 2. Hash navigation fix (`/#contact`, `/#work`, etc.) on click AND initial load.
 * 3. Back/forward scroll restoration without fighting native history.
 * 4. Gentle reveals (all sizes) + desktop-only (>=1024px) subtle magnetic & 6deg tilt.
 */
export function MotionController({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Mount Lenis + handle hash clicks and initial-load hash scrolling
  useEffect(() => {
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenisController = { lenis: null as ReturnType<typeof initLenisOnGsapTicker>["lenis"], destroy: () => {} };
    if (!reduced) {
      try {
        lenisController = initLenisOnGsapTicker();
      } catch {
        // Older Smart TV browser fallback: native scrolling stays active
      }
    }

    // Intercept same-page hash link clicks so every `#section` scrolls via Lenis with header offset
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href) return;

      let hash = "";
      if (href.startsWith("#")) {
        hash = href;
      } else if (href.startsWith("/#") && window.location.pathname === "/") {
        hash = href.slice(1);
      } else {
        return;
      }

      if (hash.length <= 1) return;
      if (!document.getElementById(hash.slice(1))) return;

      e.preventDefault();
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", `${window.location.pathname}${hash}`);
      }
      scrollToHashTarget(hash, false);
    };

    const onHashChange = () => {
      if (window.location.hash) {
        scrollToHashTarget(window.location.hash, false);
      }
    };

    document.addEventListener("click", onDocumentClick);
    window.addEventListener("hashchange", onHashChange);

    // Handle initial load / cross-route navigation WITH a hash (e.g. localhost:3000/#contact)
    const timers: number[] = [];
    if (window.location.hash) {
      const initialHash = window.location.hash;
      const runHashScroll = () => {
        ScrollTrigger.refresh();
        scrollToHashTarget(initialHash, true);
      };

      // Run after paint, after fonts ready, and once more after images settle
      requestAnimationFrame(() => {
        timers.push(window.setTimeout(runHashScroll, 80));
      });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          timers.push(window.setTimeout(runHashScroll, 60));
        }).catch(() => {});
      }
      const onLoad = () => {
        timers.push(window.setTimeout(runHashScroll, 100));
      };
      if (document.readyState === "complete") {
        timers.push(window.setTimeout(runHashScroll, 220));
      } else {
        window.addEventListener("load", onLoad, { once: true });
      }
    }

    // GSAP animations (skip under reduced motion)
    let mm: ReturnType<typeof gsap.matchMedia> | null = null;
    let ctx: ReturnType<typeof gsap.context> | null = null;

    if (!reduced) {
      try {
        ensureGsapRegistered();
        mm = gsap.matchMedia();

        ctx = gsap.context(() => {
        // 1. Crisp hero entrance stagger (non-blocking — fast settle)
        const heroItems = gsap.utils.toArray<HTMLElement>("[data-hero-stagger]");
        if (heroItems.length > 0) {
          gsap.from(heroItems, {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.06,
            ease: "expo.out",
            clearProps: "transform,opacity",
          });
        }

        // 3. Staggered 3D lift-in reveal batches across sections & cards
        ScrollTrigger.batch("[data-reveal='up']", {
          start: "top 92%",
          once: true,
          onEnter: (batch) => {
            gsap.fromTo(
              batch,
              {
                y: 34,
                opacity: 0,
                rotateX: 8,
                scale: 0.985,
                transformPerspective: 950,
                transformOrigin: "center top",
              },
              {
                y: 0,
                opacity: 1,
                rotateX: 0,
                scale: 1,
                duration: 0.78,
                stagger: 0.065,
                ease: "expo.out",
                clearProps: "transform,opacity",
              }
            );
          },
        });

        // 3b. Smooth editorial clip-reveal on section H2 headings
        gsap.utils.toArray<HTMLElement>("section h2").forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(0 0 100% 0)", y: 20, opacity: 0.2 },
            {
              clipPath: "inset(0 0 0% 0)",
              y: 0,
              opacity: 1,
              duration: 0.72,
              ease: "expo.out",
              clearProps: "clipPath,transform,opacity",
              scrollTrigger: {
                trigger: el,
                start: "top 92%",
                once: true,
              },
            }
          );
        });

        // 4. Subtle 3D parallax depth on hero & about artwork
        gsap.utils.toArray<HTMLElement>("[data-parallax='hero']").forEach((el) => {
          gsap.to(el, {
            yPercent: 12,
            scale: 1.09,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.45,
            },
          });
        });

        gsap.utils.toArray<HTMLElement>("[data-parallax='about']").forEach((el) => {
          gsap.to(el, {
            yPercent: 10,
            scale: 1.07,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.55,
            },
          });
        });

        // 4b. Scroll-scrubbed inner parallax on all showcased project covers (not personal photos)
        gsap.utils.toArray<HTMLElement>("[data-cover-parallax]").forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: -5 },
            {
              yPercent: 5,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.5,
              },
            }
          );
        });

        // 4c. Smooth curtain clip-reveal on showcased project cover frames
        gsap.utils.toArray<HTMLElement>("[data-cover-reveal]").forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(8% 0% 8% 0% round 16px)", scale: 1.03 },
            {
              clipPath: "inset(0% 0% 0% 0% round 16px)",
              scale: 1,
              duration: 0.85,
              ease: "expo.out",
              clearProps: "clipPath,transform",
              scrollTrigger: {
                trigger: el,
                start: "top 92%",
                once: true,
              },
            }
          );
        });

        // 5. Scroll-scrubbed brand asterisk rotation
        gsap.utils.toArray<HTMLElement>("[data-spin-scroll]").forEach((el) => {
          gsap.to(el, {
            rotation: 360,
            ease: "none",
            scrollTrigger: {
              trigger: document.body,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.5,
            },
          });
        });

        // 6. Scroll-linked horizontal shift on discipline marquee wrapper
        gsap.utils.toArray<HTMLElement>("[data-scroll-shift]").forEach((el) => {
          gsap.fromTo(
            el,
            { xPercent: 0 },
            {
              xPercent: -6,
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.6,
              },
            }
          );
        });

        // Desktop-only (>=1024px) subtle magnetic CTA and card 3D tilt (never pushes target off pointer)
        mm?.add("(min-width: 1024px)", () => {
          const cleanups: Array<() => void> = [];

          document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
            const xTo = gsap.quickTo(el, "x", { duration: 0.3, ease: "expo.out" });
            const yTo = gsap.quickTo(el, "y", { duration: 0.3, ease: "expo.out" });
            const onMove = (e: MouseEvent) => {
              const r = el.getBoundingClientRect();
              const dx = Math.max(-6, Math.min(6, (e.clientX - (r.left + r.width / 2)) * 0.1));
              const dy = Math.max(-6, Math.min(6, (e.clientY - (r.top + r.height / 2)) * 0.1));
              xTo(dx);
              yTo(dy);
            };
            const onLeave = () => {
              xTo(0);
              yTo(0);
            };
            el.addEventListener("mousemove", onMove);
            el.addEventListener("mouseleave", onLeave);
            cleanups.push(() => {
              el.removeEventListener("mousemove", onMove);
              el.removeEventListener("mouseleave", onLeave);
            });
          });

          document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((el) => {
            const onMove = (e: MouseEvent) => {
              const r = el.getBoundingClientRect();
              const nx = (e.clientX - r.left) / r.width;
              const ny = (e.clientY - r.top) / r.height;
              const px = nx - 0.5;
              const py = ny - 0.5;
              el.style.setProperty("--glare-x", `${(nx * 100).toFixed(1)}%`);
              el.style.setProperty("--glare-y", `${(ny * 100).toFixed(1)}%`);
              el.style.setProperty("--glare-o", "1");
              gsap.to(el, {
                rotationY: px * 7,
                rotationX: -py * 7,
                y: -4,
                transformPerspective: 1000,
                duration: 0.32,
                ease: "expo.out",
              });
            };
            const onLeave = () => {
              el.style.setProperty("--glare-o", "0");
              gsap.to(el, {
                rotationY: 0,
                rotationX: 0,
                y: 0,
                duration: 0.48,
                ease: "expo.out",
                clearProps: "transform",
              });
            };
            el.addEventListener("mousemove", onMove);
            el.addEventListener("mouseleave", onLeave);
            cleanups.push(() => {
              el.removeEventListener("mousemove", onMove);
              el.removeEventListener("mouseleave", onLeave);
            });
          });

          return () => cleanups.forEach((fn) => fn());
        });
      });

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => {});
      }
      } catch {
        // If GSAP fails on an older Smart TV browser, keep all content visible and interactive
      }
    }

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      document.removeEventListener("click", onDocumentClick);
      window.removeEventListener("hashchange", onHashChange);
      mm?.revert();
      ctx?.revert();
      lenisController.destroy();
    };
  }, [pathname]);

  return <>{children}</>;
}
