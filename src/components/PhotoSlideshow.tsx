"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { GALLERY_PHOTOS } from "@/content/gallery";

/**
 * Free-standing, seamless infinite-loop photo slideshow (zero outer card/frame/border).
 *
 * Fixes:
 * - Triple-buffered circular track ensures BOTH sides of slide 1 are always populated
 *   (no blank empty space on the left!).
 * - Every slide preserves its OWN natural aspect ratio (portrait 3:4, landscape 3:2,
 *   landscape 4:3) tightly with zero cropping or letterboxing.
 * - Real DOM centering computes exact translateX regardless of differing slide widths.
 * - Drag > 6px is treated as a swipe; < 6px clicks cleanly to centre or open full-screen viewer.
 */
export function PhotoSlideshow() {
  const count = GALLERY_PHOTOS.length;

  // Triple-clone list: [cloneSet0, realMiddleSet1, cloneSet2]
  const loopSlides = useMemo(
    () => [
      ...GALLERY_PHOTOS.map((p, i) => ({ ...p, realIdx: i, key: `c0-${p.id}` })),
      ...GALLERY_PHOTOS.map((p, i) => ({ ...p, realIdx: i, key: `c1-${p.id}` })),
      ...GALLERY_PHOTOS.map((p, i) => ({ ...p, realIdx: i, key: `c2-${p.id}` })),
    ],
    []
  );

  // Start in the middle copy so neighbours exist immediately on both left and right
  const [virtualIdx, setVirtualIdx] = useState(count);
  const [animateSlide, setAnimateSlide] = useState(true);
  const [paused, setPaused] = useState(false);
  const [viewerIdx, setViewerIdx] = useState<number | null>(null);
  const [trackOffset, setTrackOffset] = useState(0);
  const [dragDelta, setDragDelta] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dragStartX = useRef<number | null>(null);
  const dragMoved = useRef(false);
  const viewerCloseRef = useRef<HTMLButtonElement>(null);

  const activeReal = ((virtualIdx % count) + count) % count;

  const step = useCallback(
    (delta: number) => {
      setAnimateSlide(true);
      setVirtualIdx((prev) => {
        const next = prev + delta;
        // Safety keep within the 3x buffer range
        if (next < 0) return count;
        if (next >= count * 3) return count * 2 - 1;
        return next;
      });
    },
    [count]
  );

  // Measure real DOM widths so mixed-ratio slides center dead-on across viewports
  const measureCenter = useCallback(() => {
    const vp = viewportRef.current;
    const activeEl = slideRefs.current[virtualIdx];
    if (!vp || !activeEl) return;
    const vpCenter = vp.clientWidth / 2;
    const slideCenter = activeEl.offsetLeft + activeEl.offsetWidth / 2;
    setTrackOffset(vpCenter - slideCenter);
  }, [virtualIdx]);

  useLayoutEffect(() => {
    measureCenter();
  }, [measureCenter]);

  const normalizeClone = useCallback(() => {
    if (virtualIdx < count) {
      setAnimateSlide(false);
      setVirtualIdx((prev) => prev + count);
    } else if (virtualIdx >= count * 2) {
      setAnimateSlide(false);
      setVirtualIdx((prev) => prev - count);
    }
  }, [virtualIdx, count]);

  // After finishing an animated slide into clone buffer, silently snap back to middle copy
  const handleTrackTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
    normalizeClone();
  };

  // Backup timer in case transitionend is skipped (e.g. background tab or rapid clicks)
  useEffect(() => {
    if (virtualIdx >= count && virtualIdx < count * 2) return;
    const id = window.setTimeout(normalizeClone, 580);
    return () => window.clearTimeout(id);
  }, [virtualIdx, count, normalizeClone]);

  // Re-enable transitions on the next frame after an invisible snap
  useEffect(() => {
    if (!animateSlide) {
      const id = window.requestAnimationFrame(() => setAnimateSlide(true));
      return () => window.cancelAnimationFrame(id);
    }
  }, [animateSlide]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onResize = () => measureCenter();
    window.addEventListener("resize", onResize);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize);
      ro.observe(vp);
    }

    const timer = window.setTimeout(onResize, 120);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
      ro?.disconnect();
    };
  }, [measureCenter]);

  // Move strictly every 5 seconds unless manually paused, dragging, or viewer is open
  useEffect(() => {
    if (paused || isDragging || viewerIdx !== null) return;

    const timer = window.setTimeout(() => {
      if (!document.hidden) {
        step(1);
      }
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [paused, isDragging, viewerIdx, virtualIdx, step]);

  // Viewer keyboard & scroll lock
  useEffect(() => {
    if (viewerIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    viewerCloseRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewerIdx(null);
      if (e.key === "ArrowRight") setViewerIdx((prev) => (prev === null ? 0 : (prev + 1) % count));
      if (e.key === "ArrowLeft")
        setViewerIdx((prev) => (prev === null ? 0 : (prev - 1 + count) % count));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [viewerIdx, count]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragStartX.current = e.clientX;
    dragMoved.current = false;
    setIsDragging(true);
    setDragDelta(0);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    if (Math.abs(dx) > 6) {
      dragMoved.current = true;
    }
    setDragDelta(dx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    setIsDragging(false);
    setDragDelta(0);
    if (Math.abs(dx) > 48) {
      step(dx < 0 ? 1 : -1);
    }
  };

  const currentPhoto = GALLERY_PHOTOS[activeReal];

  return (
    <div ref={rootRef} className="ss-root">
      {/* Full-width free-standing infinite track — no box, frame, border, or panel */}
      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Event and hackathon photos"
        className="ss-viewport"
      >
        <div
          onTransitionEnd={handleTrackTransitionEnd}
          className="ss-track"
          style={{
            transform: `translate3d(${trackOffset + dragDelta}px, 0, 0)`,
            transition:
              isDragging || !animateSlide
                ? "none"
                : "transform 520ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {loopSlides.map((photo, idx) => {
            const isCurrent = idx === virtualIdx;
            return (
              <button
                key={photo.key}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => {
                  if (dragMoved.current) {
                    dragMoved.current = false;
                    return;
                  }
                  if (isCurrent) {
                    setViewerIdx(photo.realIdx);
                  } else {
                    setAnimateSlide(true);
                    setVirtualIdx(idx);
                  }
                }}
                aria-label={`View photo ${photo.realIdx + 1}: ${photo.caption}`}
                data-track={`photo-${photo.id}`}
                className="ss-slide"
                style={{
                  // Preserve each photo's exact natural aspect ratio tightly with zero cropping or letterboxing
                  width: "auto",
                  height: "100%",
                  maxHeight: "100%",
                  aspectRatio: `${photo.width} / ${photo.height}`,
                  transform: isCurrent ? "scale(1)" : "scale(0.92)",
                  opacity: isCurrent ? 1 : 0.62,
                  transition:
                    isDragging || !animateSlide
                      ? "none"
                      : "transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  draggable={false}
                  loading={idx >= count - 2 && idx <= count + 2 ? "eager" : "lazy"}
                  onLoad={measureCenter}
                  className="ss-img"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle 5-second progress bar + Caption below image + Controls */}
      <div className="site-container stack-sm">
        <div aria-hidden="true" className="ss-progress-rail">
          {!paused && !isDragging && viewerIdx === null ? (
            <div
              key={activeReal}
              className="slide-progress-bar ss-progress-fill"
            />
          ) : null}
        </div>

        <div className="ss-controls-row">
          <p className="t-body" style={{ fontWeight: 500, color: "var(--text)" }}>
            {currentPhoto.caption}
          </p>

          <div className="ss-controls">
            <span className="ss-counter">
              {activeReal + 1} / {count}
            </span>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              className="ss-btn"
            >
              {paused ? (
                <Play className="icon-sm" aria-hidden="true" />
              ) : (
                <Pause className="icon-sm" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="ss-btn"
            >
              <ChevronLeft className="icon-sm" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="ss-btn"
            >
              <ChevronRight className="icon-sm" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Full-screen viewer preserving natural aspect ratio */}
      {viewerIdx !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={GALLERY_PHOTOS[viewerIdx].caption}
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewerIdx(null);
          }}
          className="ss-viewer"
        >
          <button
            ref={viewerCloseRef}
            type="button"
            onClick={() => setViewerIdx(null)}
            aria-label="Close full-screen photo"
            className="ss-viewer-close"
          >
            <X className="icon-lg" aria-hidden="true" />
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={GALLERY_PHOTOS[viewerIdx].src}
            alt={GALLERY_PHOTOS[viewerIdx].alt}
            width={GALLERY_PHOTOS[viewerIdx].width}
            height={GALLERY_PHOTOS[viewerIdx].height}
            className="ss-viewer-img"
          />

          <div className="ss-viewer-bar">
            <button
              type="button"
              onClick={() => setViewerIdx((viewerIdx - 1 + count) % count)}
              aria-label="Previous image"
              className="ss-viewer-btn"
            >
              <ChevronLeft className="icon-lg" aria-hidden="true" />
            </button>
            <div style={{ textAlign: "center" }}>
              <p className="t-body" style={{ color: "#FFFFFF" }}>{GALLERY_PHOTOS[viewerIdx].caption}</p>
              <p className="t-small tabular-nums" style={{ color: "rgba(255,255,255,0.75)" }}>
                {viewerIdx + 1} / {count}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewerIdx((viewerIdx + 1) % count)}
              aria-label="Next image"
              className="ss-viewer-btn"
            >
              <ChevronRight className="icon-lg" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
