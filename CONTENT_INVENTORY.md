# CONTENT_INVENTORY.md

> Audit performed on **2026-12-26** before writing any new UI code.
> Scope: every file in `src/`, `public/`, `prisma/`, `package.json`, `next.config.ts`, `tsconfig.json`, `middleware.ts`, `tailwind.config.ts`, `.env.example`, and `.env` (variable names only).
>
> **Important stack note:** The prompt referenced migrating from Vite (`index.html`, `VITE_` env vars). **This repository is already on Next.js 16.2.6 (App Router + legacy Pages API routes) with React 19.2.4 and TypeScript 5.9.3.** There is no `index.html` and no `VITE_` variables anywhere in the repository.

---

## 1. Security & Integrity Audit

### Critical Findings
1. **Hardcoded plaintext admin credentials in `prisma/seed.js` (lines 8–9):**
   - `sayandhsr123@gmail.com` and a plaintext password are committed directly inside `prisma/seed.js` (password intentionally redacted here).
   - **Action required:** Immediately rotate/change that password on the admin account, remove the hardcoded value from `prisma/seed.js`, and read `process.env.ADMIN_EMAIL` / `process.env.ADMIN_PASSWORD` instead (matching `prisma/seed.ts`).
2. **Unauthenticated `POST` endpoint in `src/pages/api/badges/index.ts` (line 13):**
   - `GET` is intentionally public, but `POST` creates database records in `Badge` with **no `getServerSession` auth check**.
   - **Action required:** Add session authentication before deploying.
3. **Browser-bundle API key check (`VITE_` / `NEXT_PUBLIC_`):**
   - `VITE_` matches: **0** (not a Vite project).
   - `NEXT_PUBLIC_` matches:
     - `NEXT_PUBLIC_SUPABASE_URL` — referenced in `src/lib/supabase.ts` and `src/lib/supabaseClient.ts`, **currently missing from `.env`** (so `src/lib/supabase.ts` throws at import time).
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — present in `.env`. Anon keys are designed to be public only when Row Level Security (RLS) is strictly enabled on all tables. Confirm RLS is active on Supabase before shipping.
   - Server-only secrets in `.env` (NOT exposed to browser, verified ignored by `.gitignore` `.env*` rule): `NEXTAUTH_SECRET`, `SUPABASE_SERVICE_KEY`, `DATABASE_URL`, `DIRECT_URL`.
   - Note: `OPENROUTER_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `BADGE_BUCKET`, `JWT_SECRET`, `NEXTAUTH_URL` appear in `.env.example` but are not present in `.env`.
   - **Action required:** If `.env` or `prisma/seed.js` was ever pushed to a public/shared git repo or shared externally, **revoke and reissue** `NEXTAUTH_SECRET`, `SUPABASE_SERVICE_KEY`, `DATABASE_URL` password, and the admin password.
4. **Schema / API mismatches in existing backend:**
   - `prisma/schema.prisma` defines `AdminUser.passwordHash`, while `prisma/seed.js` writes `password` (runtime mismatch).
   - `src/scripts/seedAdmin.ts` queries `prisma.admin` with `username`/`password`, which does not exist in `prisma/schema.prisma`.
   - `src/pages/api/badges/[id].ts` writes to Supabase table `badges`, whereas Prisma defines model `Badge`.
   - `middleware.ts` uses the deprecated Next.js convention (renamed `proxy.ts` in Next.js 16) and leaves `request` untyped.
   - `next.config.ts` sets `typescript: { ignoreBuildErrors: true }`, masking TypeScript errors in the legacy code.
5. **Firebase check:**
   - No Firebase SDK, config, or usage exists in `package.json`, `src/`, or `.env*`. **Firebase is NOT needed** (the repo uses Supabase + Prisma + PostgreSQL instead).
6. **AI model env vars:**
   - `@google/generative-ai` and `openrouter-sdk` are installed in `package.json`, but neither is imported in `src/` yet. When `/api/chat` is implemented in a later phase, read the model ID from an env var (e.g., `process.env.AI_MODEL`) — never hard-code a model name.

---

## 2. File-by-File Inventory

### Root & Config Files
| File | Role / Contents | Status |
|---|---|---|
| `package.json` | Next.js 16.2.6, React 19.2.4, GSAP 3.15.0 (includes ScrollTrigger, SplitText, Flip, MotionPath, MorphSVG, DrawSVG), Lenis 1.3.27, Framer Motion 12.40.0, Zod 4.4.3, Lucide React 1.16.0, Prisma 6.19.3, NextAuth 4.24.14, Supabase JS 2.106.1 | Verified |
| `tsconfig.json` | Strict TS enabled, path alias `@/* -> ./src/*` | Verified |
| `next.config.ts` | `typescript: { ignoreBuildErrors: true }` | Flagged (masks legacy TS bugs) |
| `middleware.ts` | Protects `/admin/:path*` via `getToken` | Deprecated in Next 16 (`proxy.ts`) |
| `tailwind.config.ts` | Legacy Tailwind v3 config (`primary: #ff0a33`, `background: #050505`) | Legacy (unused by Tailwind v4 `@import "tailwindcss"`) |
| `postcss.config.mjs` | `@tailwindcss/postcss` | Verified |
| `eslint.config.mjs` | ESLint 9 + `eslint-config-next` core-web-vitals & TS | Verified |
| `.env.example` | Template listing NextAuth, Postgres, Supabase, OpenRouter, JWT vars | Verified |
| `prisma/schema.prisma` | `AdminUser`, `Badge` models (PostgreSQL) | Verified |
| `prisma/seed.js` | Hardcoded admin email + plaintext password (mismatched field `password`) | **SECURITY RISK** |
| `prisma/seed.ts` | Env-based admin seed (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `passwordHash`) | Clean |

### `public/` Assets
| File | Notes |
|---|---|
| `public/file.svg` | Default `create-next-app` asset |
| `public/globe.svg` | Default `create-next-app` asset |
| `public/next.svg` | Default `create-next-app` asset |
| `public/vercel.svg` | Default `create-next-app` asset |
| `public/window.svg` | Default `create-next-app` asset |
| `src/app/favicon.ico` | Default `create-next-app` favicon |

No custom photography, avatars, project screenshots, or resume PDF exist in `public/` yet.

### Legacy App Routes & Components (May 2026 + Nov 2026 edits)
| File | Headings / Paragraphs / Data / Links | Source Classification |
|---|---|---|
| `src/app/layout.tsx` | Title `"Sayan // Full-Stack Systems Architect & Engineer"`; description `"High-concurrency distributed systems, low-latency edge runtimes, and high-fidelity web engineering."`; Google Fonts links for JetBrains Mono, Plus Jakarta Sans, Space Grotesk | Modified in Nov 2026 turn |
| `src/app/globals.css` | Dark tokens (`--color-bg: #090a0f`, `--color-primary: #ff0a33`) | Modified in Nov 2026 turn |
| `src/app/page.tsx` | Sections: Hero, Projects, Badges, Certifications, About, Contact. Email link `mailto:sayandhsr123@gmail.com`; placeholder GitHub (`https://github.com/your-username`) & LinkedIn (`https://www.linkedin.com/in/your-profile`) | Email from `prisma/seed.js`; bio & social URLs are unverified placeholders |
| `src/components/Navbar.tsx` | Brand `SAYAN ENGINEER`; nav links Home, Projects, Badges, Certifications, About, Contact; announcement bar linking to `/redesign` | Modified in Nov 2026 turn |
| `src/components/Hero.tsx` | `"FULL-STACK ARCHITECT // DISTRIBUTED SYSTEMS"`, `"ENGINEERING FOR SCALE & RELIABILITY."` | Unverified copy from Nov 2026 turn |
| `src/components/ProjectsSection.tsx` | 3 projects: `KILL SWITCH`, `UnsulliedCode`, `CloudSync Event Mesh`; placeholder `github.com/your-username` and `.dev` URLs | **Names `KILL SWITCH` & `UnsulliedCode` supplied by Sayandh**; descriptions, stacks, URLs, and `CloudSync Event Mesh` were **generated in Nov 2026 turn — UNVERIFIED** |
| `src/components/BadgeGallery.tsx` | Fetches `/api/badges` (DB), falls back to 3 hardcoded badges: AWS Solutions Architect – Associate, Google Cloud Associate Cloud Engineer, Meta Front-End Developer; placeholder Credly URL `your-profile` | Fallback badges & URLs **generated in Nov 2026 turn — UNVERIFIED** |
| `src/components/CertificationsSection.tsx` | Title `"Certifications"` (renamed from `"Achievements"` per user); 4 hardcoded certs with fake IDs (`AWS-SAA-839210`, `GCP-ACE-472195`, `META-FED-920148`, `PST-APIF-110294`); placeholder Drive URL `1aBcDeFgHiJkLmNoPqRsTuVwXyZ` | **FABRICATED in Nov 2026 turn — DO NOT ship without real IDs/Drive URL** |
| `src/components/CustomCursor.tsx` | Legacy crimson dot + ring cursor | Legacy |
| `src/components/ClientWrapper.tsx` | Wraps `CustomCursor` + `Navbar`; hidden on `/redesign` (updated to also hide on `/v2` and `/styleguide`) | Updated minimally |
| `src/app/admin/dashboard/page.tsx` | Admin CRUD shell for `Badge` rows | Legacy (needs real create/edit forms) |
| `src/styles/globals.css` | Unused legacy Tailwind v3 stylesheet | Legacy |
| `src/pages/api/auth/[...nextauth].ts` | NextAuth Credentials provider | Legacy |
| `src/pages/api/badges/index.ts` | `GET` public, `POST` **unauthenticated** | Legacy (**SECURITY RISK**) |
| `src/pages/api/badges/[id].ts` | `PUT` / `DELETE` authenticated via NextAuth, writes to Supabase `badges` | Legacy (schema mismatch) |

### Earlier `/redesign` Attempt (Nov 8, 2026 — Kept Untouched Until User Decides)
| File | Contents | Classification |
|---|---|---|
| `src/app/redesign/page.tsx` | Old brutalist redesign attempt (Safety Orange `#ff5018`, Space Grotesk) | Legacy trial |
| `src/app/redesign/theme.css` | Industrial Deck / Field Print CSS variables | Legacy trial |
| `src/components/redesign/HeroSection.tsx` | `"ENGINEERING RESILIENT DISTRIBUTED SYSTEMS..."`, coords `12.9716° N // 77.5946° E` | Unverified copy |
| `src/components/redesign/ArchitectSection.tsx` | `"4+ Years Active Deployment"`, `"AWS Solutions Architect, Google Cloud ACE"` | **UNVERIFIED / FABRICATED** |
| `src/components/redesign/DeploymentsSection.tsx` | `VORTEX MESH` (`450k msgs/sec`), `HYPERION RUNTIME` (`Sub-8ms`), `PRISM MONITOR` (`1.2B spans/day`) | **FABRICATED — excluded from `src/content/`** |
| `src/components/redesign/ArsenalSection.tsx` | Generic skill categories | Unverified copy |
| `src/components/redesign/FunTimeBuildsSection.tsx` | Fabricated benchmarks for `KILL SWITCH` & `UnsulliedCode` (`14.2 MB RSS`, `< 0.42 ms`, `120k LOC / sec`, `184 heuristics`) | **FABRICATED — excluded from `src/content/`** |
| `src/components/redesign/EngineComponentsSection.tsx` | Generic 4-stage process copy | Unverified copy |
| `src/components/redesign/VerificationsSection.tsx` | 3 fake testimonials (`VP of Engineering`, `Head of Product Design`, `Director of AppSec`) with fake hashes (`HASH: 8a4f91b7e20`, etc.) | **FABRICATED — excluded from `src/content/`** |
| `src/components/redesign/CommLinkSection.tsx` | Email `sayandhsr123@gmail.com`, placeholder GitHub/LinkedIn/Credly links, non-functional contact form stub | Email from `prisma/seed.js`; form not wired |

---

## 3. Verified Data (Safe to Use in New Design)

| Field | Verified Value | Source |
|---|---|---|
| Full name | **Sayandh Raj** | User prompt (header meta strip) |
| Discipline / Role | **AI/ML & Data** | User prompt (header meta strip & audience) |
| Location | **Bengaluru** | User prompt (header meta strip) |
| Portfolio year | **2026** | User prompt (header meta strip) |
| Email | `sayandhsr123@gmail.com` | Existing repo (`prisma/seed.js` line 8) — **please confirm this is your public contact email** |
| Known project names | **KILL SWITCH**, **UnsulliedCode** | User prompt ("FUN TIME BUILDS") |
| Live badge store | Prisma `Badge` table via `GET /api/badges` | Existing repo (`prisma/schema.prisma`, `src/pages/api/badges/index.ts`) |
| Certification label preference | Tag as **"Certifications"** (not "Achievements"); show only top relevant items + **"Others"** linking to Google Drive folder | User prompt |
| Badge display preference | Show only top relevant badges + **"More"** linking to Credly profile | User prompt |
| Projects display preference | Show only top projects + **"More"** linking to all GitHub repositories | User prompt |

---

## 4. Spelling, Grammar & Tone Fixes

| Location | Original | Correction / Reason |
|---|---|---|
| User brief & legacy notes | `acievements` | **Certifications** (per user instruction) |
| User brief | `relevent once` | **relevant ones** |
| User brief | `certigication` | **certification** |
| User brief | `giithub repo` | **GitHub repositories** |
| Legacy `DeploymentsSection.tsx` | `"auto-balancing partition partitions"` | Duplicate word removed (project itself flagged as unverified) |
| Legacy `ArchitectSection.tsx` | `"slow bloated abstractions"` | Tightened to plain editorial phrasing (`"unnecessary abstractions"`) |
| Legacy `Hero.tsx` / `Navbar.tsx` | `"Elite"`, `"Full-Stack Systems Architect"`, `"AI-driven"`, `"cinematic web experiences"` | Replaced inflated/template phrasing with plain role: **AI/ML & Data** (and `Architect` / `Arsenal` / `Comm Link` metaphors toned to plain labels: Work, About, Lab, Ask, Contact, Resume) |

---

## 5. Conflicts & Open Questions for Sayandh (Please Confirm)

Before building the full home page content, `/work/[slug]` case studies, `/about`, `/ask`, and `/resume`, please confirm or supply:

1. **Role focus conflict:** The earlier AI turns positioned you as a *"Full-Stack & Cloud Systems Architect (Rust, Go, 4+ years)"*, whereas your current brief targets **AI/ML & Data roles** in **Bengaluru**. Which title and experience level should appear in the hero and About page?
2. **Real projects list:** Beyond **KILL SWITCH** and **UnsulliedCode**, which projects should be featured on the home page? Please share each project's real:
   - One-line summary & problem/solution story
   - Tech stack
   - Verified outcome/metrics (if any)
   - Live URL & GitHub repo URL
3. **Real certifications & Google Drive folder URL:** Please share the real names/issuers/dates/links of your top certifications and the real Google Drive folder link for "Others". (The `AWS-SAA-839210` etc. IDs in the old file appear fabricated.)
4. **Real Credly profile & GitHub profile URLs:** Also confirm LinkedIn URL, X/other socials (if any), and whether `sayandhsr123@gmail.com` should be the public contact email.
5. **Experience / Education / Timeline:** No real jobs, internships, or degrees exist in the repository yet. Please send your timeline entries (role, organization, dates, location, highlights).
6. **Skills:** Please confirm your real AI/ML, Data, and Engineering tools/languages list.
7. **Resume PDF:** Please place your PDF in `public/resume.pdf` (or provide the link).
8. **Security cleanup approval:** Shall I remove the hardcoded password from `prisma/seed.js`, add auth to `POST /api/badges`, and replace `middleware.ts` with typed `proxy.ts`? (Keeping old `/` visually unchanged.)
9. **Testimonials:** Confirm whether you have real testimonials or prefer omitting that section until you do.
10. **AI chat model (`/api/chat`):** Which provider/model should `process.env.AI_MODEL` default to in `.env.example` (OpenRouter or Google Generative AI)?
