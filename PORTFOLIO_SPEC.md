# Sayandh Raj Portfolio — Spec v3

This is the authoritative specification for Sayandh Raj's portfolio redesign.

- Light theme (`#FFFFFF`) is the default on every first visit.
- Dark theme (`#0F1E17` deep forest + `#A31C1B` crimson fills + `#FF8A84` link accent) is optional via one sun/moon toggle.
- One font family: **Manrope** (400, 500, 600). Sentence case everywhere. Nothing under 14px.
- Zero AI chatbot, zero terminal mode, zero recruiter view, zero command palette, zero `/lab`, zero motion toggle, zero custom cursor, zero top meta strip, zero divider lines, zero fake/placeholder metrics or internal labels.
- Pages: `/` (home), `/work/[slug]`, `/styleguide` (remove before launch), `404`.
- Home sections: Hero (`100svh`), Focus (`What I work on`), Work (`Selected projects`, 6 repos in 8+4 / 4+8 / 6+6 bento), About (`About me`), Skills (`Skills and tools`), Experience (`Experience and education`), Contact (`Let's work together`), Footer.
- Six pinned repos: `AI-Assist`, `ai-code-re`, `ai_studynwork`, `power-bi-dashboards`, `ai-resume-builder`, `crop-forecast-pro`.
- Contact form delivers through `/api/contact` with Zod validation, rate limit, and honeypot.
- Motion: GSAP + ScrollTrigger + Lenis, `700ms expo.out` entrances, `300ms` hovers, zero scroll pinning on home, below 1024px drops tilt/magnetic/distortion/parallax, respects `prefers-reduced-motion`, content always visible without JS.
