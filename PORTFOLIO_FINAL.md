# Sayandh Raj Portfolio — Final Build Spec (v5)

Overrides `PORTFOLIO_SPEC.md` (v3) and `PORTFOLIO_UPDATE.md` (v4).
- Light theme default (`#FFFFFF`); dark optional (`#0F1E17` forest + `#A31C1B` crimson fills + `#FF8A84` links).
- No AI bot, terminal, search, recruiter button, lab page, meta strip, or divider lines.
- `cvAvailable: false` (no CV / Résumé button).
- All URLs live in `src/content/links.ts`; all copy in `src/content/copy.ts`; special days in `src/content/special-days.ts`; gallery in `src/content/gallery.ts`; achievements in `src/content/achievements.ts`.
- Hero leads with `"I'm Sayandh Raj."` + role + intro + Today box (`Asia/Kolkata`).
- Section heading `"Selected projects"` renamed to `"Projects"`. Footer `"© 2027 Sayandh Raj"`.
- `#achievements` section with free-standing full-width slideshow + confirmed cards.
- Hidden `/admin` dashboard triggered via `#404` in contact message + `ADMIN_PASSWORD` trust cookie (30 days), server-side rate limiting, `/api/track` privacy-safe analytics, and 6 working tabs.
