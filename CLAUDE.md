# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # dev server (falls back off :3000 if taken — read the port it prints)
npm run build     # production build; runs tsc, does NOT run ESLint
npm run start     # serve the production build
npm run lint      # eslint . — must be run manually, the build does NOT run it
npx tsc --noEmit  # typecheck alone
```

Next 16 removed `next lint`, so `lint` calls `eslint .` directly against the flat config in `eslint.config.mjs` (ESLint 9). Next 16 also dropped support for the `eslint` key in `next.config.mjs` — don't re-add `ignoreDuringBuilds` there, it is silently ignored and logs a warning. ESLint never runs as part of `npm run build`, so run it explicitly before considering work done. `src/` is currently lint-clean; keep it that way. There is no test suite.

## What this is

Personal portfolio plus an admin console (Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4, Framer Motion 12). All user-facing copy is in **French**; `<html lang="fr">`. Deployed at yattara.dev.

The site was rebuilt from a dark, 3D-heavy design into a **light editorial** one. The public site runs on `next`, `react`, `react-dom`, `framer-motion`, `react-icons` and `date-fns` (`intervalToDuration` only, for the hero counter's calendar arithmetic — see below); the rest of `package.json` belongs to the admin console (shadcn/base-ui, drizzle, the S3 client). If you find yourself reaching for `three`, `@react-three/*`, or a second UI kit, that contradicts the design direction — ask first.

## Architecture

One route. `src/app/page.tsx` renders `PortfolioApp`, a `"use client"` component that composes every section and owns the layout container:

```
layout.tsx  → fonts + globals.css, no visual chrome
page.tsx    → PortfolioApp
              ├─ NavBar        (fixed, z-50, own scroll-spy)
              └─ main
                 ├─ section id="home"     → Hero → HeroContent
                 ├─ WaveRule              (the one divider, below the hero)
                 ├─ section id="projects" → Projects  (01)
                 ├─ section id="skills"   → Skills    (02, « Expertise »)
                 ├─ section id="parcours" → Journey   (03, hidden when the table is empty)
                 └─ section id="footer"   → Footer    (04, Contact)
```

**Second route family: `/open-source`** (`src/app/(site)/open-source/`). A list page and, per project, a documentation site (`[project]/[[...page]]`, prerendered from the DB with `revalidate = 300` and `dynamicParams = true`, so a page added from the admin appears without a rebuild). Its own layout reuses `NavBar` + `MotionRoot` and adds `open-source/SiteFooter`. The content lives in the **database**: `oss_projects` and `oss_doc_pages` (migration `drizzle/0008_open_source.sql`), edited from the admin tab « Open Source » (`src/app/admin/(dashboard)/open-source/`: project list, then per project its pages with section, label, slug, Markdown with a preview, source path, order, published). `src/lib/open-source/projects.ts` and `docs.ts` are pure helpers over those rows (no `fs`, safe on the client). `content/open-source/<slug>/` is only the **import source**: `npm run db:oss-import` (`scripts/import-open-source.ts`) loads it once and skips a project that already exists unless `OSS_IMPORT_FORCE=1`, which overwrites the admin's edits. Run the migration then the import before deploying, otherwise `/open-source` errors. Markdown is rendered server-side by `components/open-source/Markdown.tsx` (react-markdown + GFM + rehype-slug + Shiki dual theme; Mermaid is drawn client-side and lazy-loaded only on doc pages); the admin preview is `MarkdownPreview.tsx` (same components, no Shiki). Relative links are resolved against the page's `source_path`: a file with a page becomes an internal link, anything else points at GitHub. Prose styles are the `.doc-*` rules in `globals.css` (no typography plugin). `NavBar` links are either `section` (scroll on `/`, `/#id` elsewhere) or `page` (a route); the scroll spy only runs on `/`.

The order tells a story aimed at recruiters (the owner targets Senior/Lead Backend .NET and Full-stack .NET/Angular roles): what I shipped, with what, then where I come from — the CV already tells the path — then contact. Navigation is `document.getElementById(id).scrollIntoView()` against those section ids — there is no router. Adding or renaming a section means updating both `PortfolioApp`'s JSX **and** `NAV_LINKS` in `src/components/main/NavBar.tsx`, which derives its scroll-spy `SECTION_IDS` from that array (plus `home`, tracked without a link: the monogram already goes back up).

## The three systems to respect

Most of the design lives in three shared primitives. Changes that bypass them are what will make this site drift back toward the generic.

### 1. Color — tokens in `globals.css`, one accent

Every color is a CSS variable on `:root`, surfaced to Tailwind through the `@theme inline` block in `globals.css` as `bg-bg`, `text-ink`, `text-ink-muted`, `border-line`, `bg-brand`, `bg-flag-*`. Never hardcode a hex in a component.

**Tailwind 4 is CSS-first: there is no `tailwind.config.ts`.** The whole theme lives in `src/app/globals.css` — `@theme inline` for the scale, `@utility` for custom classes, `@custom-variant dark` to bind `dark:` to the class instead of `prefers-color-scheme`. The `inline` keyword is load-bearing: it makes utilities point at the variable rather than copy its value, which is what lets `.admin` restyle the entire palette by cascade.

Do not reintroduce Tailwind 3. The shadcn/base-ui components here rely on ~100 variants of the form `data-open:`, `data-active:`, `data-checked:`, `data-horizontal:`, which **v3 does not generate at all, silently** — the failure mode is a component that renders with no styling rather than a build error.

The palette is a warm off-white neutral plus **one** interactive accent (`--accent`, the Guinean flag red `#CE1126`). The accent covers buttons, links, hovers and focus rings — nothing else. Resist adding a second interactive color.

**Contrast is load-bearing here, not decorative.** The flag's yellow (`#FCD116`) measures **1.41:1** on the cream background and the official green (`#009460`) measures **3.72:1**. Consequences, already enforced in the code:

- Yellow appears **nowhere on the public site**. It used to live only in `FlagRule`, the tricolor bar, which was removed from the screens at the owner's request and replaced by `WaveRule`. The admin sidebar keeps its `aria-hidden` tricolor stripe. Yellow must never carry text, an icon, or an informative graphic.
- Green **fails** the 4.5:1 bar for text (it clears 3:1, so it is fine for graphics). `--flag-green-ink` (`#00713F`, 5.85:1) exists for green text.
- `--muted` was deliberately darkened to `#55524C` (7.45:1) after the first pass read as too faint. Don't lighten it back.

If a request would put yellow on text, say so rather than shipping it.

### 2. Motion — one spec, in `Reveal.tsx`

`src/components/Reveal.tsx` is the whole animation vocabulary — it plays the role a `lib/animations.ts` would, and is deliberately NOT split into one: it also exports the `Reveal` component used by seven files, so a separate module would duplicate the same spec in two places.

It exports:

- **Constants** — `EASE` (`[0.16, 1, 0.3, 1]`, the site's only curve), `DURATION` (0.42 s, reveals), `DURATION_FAST` (0.22 s, micro-interactions), `STAGGER` (0.035 s).
- **Variants** — `fadeInUp` (the default), `fadeInDown`, `fadeIn`, `scaleIn`, `staggerContainer`, `staggerItem`. `revealItem`/`revealGroup` are kept as aliases because existing components import them.
- **Interaction presets** — `HOVER_LIFT` (`y: -2, scale: 1.01`), `TAP_PRESS` (`scale: 0.98`), `INTERACTION_TRANSITION`.
- **The component** — `<Reveal preset="up" | "down" | "in" | "scale">`, `once: true`, `immediate` for above-the-fold content. **Scroll reveals slide in sideways with a fade (the owner's request):** `Reveal` measures its own position when it enters the viewport and comes from the left (left half of the viewport) or the right (right half), `SLIDE` px; the `preset` only applies to `immediate` entries.

**Import the constants — never retype the numbers.** `Skills.tsx` once had `0.55` and `0.05` written by hand and ran its stagger at 50 ms while the rest of the site ran at 60 ms.

**Direction (updated — the owner asked for a livelier, more premium feel).** Earlier passes banned every scale transform and any decorative background. That is no longer the rule. What IS the rule:

- One curve everywhere (`EASE`). Reveals at 0.42 s, hovers at 0.22 s. No second easing curve — with one exception: **continuous** motion (the wheel's rotation) runs `linear`, because it has no start or end and an eased curve would make it speed up and brake on every turn.
- Hover lift and press are the shared presets, and they are *tiny*: −2 px and 1.01. Project images zoom to 1.03, never past 1.05.
- `scaleIn` is reserved for framed objects (project cards). Text blocks use `fadeInUp` or `fadeIn`.
- **Pirate theme (the owner's request): decorative continuous animation now has a fixed list, and nothing goes beyond it.** The theme is carried by the illustrations, and these are the only ones that move forever:
  - the ship's wheel behind the captain (`sub/HeroCaptain.tsx`): one turn in 90 s, linear, the only continuous rotation on the site.
  - the six pirate stack icons orbiting the captain (`sub/HeroOrbit.tsx`): a ring tilted −14°, one turn in 36 s, passing in front of the avatar (z 3, larger) then behind it (z 1, smaller and dimmer), plus a ±4 px swell and ±6° roll per icon. Driven by ONE time `MotionValue` advanced by `requestAnimationFrame`, every icon deriving its styles through `useTransform` — **no React render per frame**. Copy that pattern, not `setState`, for anything that moves every frame.
  - the compass beside the seniority counter (`sub/CompassDial.tsx`): ±3° around −4°, a sine with a ~10 s period, via `useTime` + `useTransform`.
  - the message bottle in the Contact header (`Floating` in `SectionHeader.tsx`, `float: true`): ±6 px bob and ±3° roll around −8°, same `useTime` pattern. The only one outside the hero.
  
  `HeroBackdrop` (two drifting veils) was removed when the wheel arrived. Every item on this list stops under reduced motion via `useReducedMotion()` (see the three layers below). Do not add another.
- **One exception, and it is not decorative:** `sub/ExperienceCounter.tsx` re-renders forever, because a live readout that stops is a broken clock. Its budget: one `setState` every 60 ms (the hundredths field needs it; nothing else on the site does), driven by `requestAnimationFrame` (which the browser suspends on a hidden tab — `setInterval` does not), in a **leaf** component so the tick never re-renders the rest of the hero. Nothing moves, nothing transforms: only digit glyphs change. Don't copy this pattern for anything that isn't reading a clock.
- Still banned: parallax, tilt-on-hover, scroll-driven cameras, bounce, typewriter effects, and rotation anywhere outside the list above.

**Prefer Framer over CSS for hover on animated elements.** A `hover:-translate-y-0.5` class gets overwritten by the inline transform Framer writes during a reveal. And if the cursor leaves mid-motion, Framer returns the element cleanly where a CSS transition jolts.

**Watch for `transition-property` collisions.** Two `transition-*` utilities on the same element (e.g. `transition-[filter,opacity]` plus `transition-transform`) leave stylesheet order to decide, so one silently loses. `ProjectImage` owns the filter transition, so its zoom lives on a wrapper `<div>`. The same trap applies to any two utilities setting the same property — `mt-auto` next to `mt-6` bit us once too.

**`prefers-reduced-motion` needs THREE layers, not one:**

1. `globals.css` — the media query only neutralizes `animation-duration`/`transition-duration`, i.e. CSS animations.
2. `MotionRoot.tsx` (`MotionConfig reducedMotion="user"`, wrapping the whole public site) — Framer rewrites inline `transform`/`opacity` every frame and never sees that media query.
3. `useReducedMotion()` **in the component** — required whenever motion does not come from a declarative prop: the rAF loop in `HeroOrbit` and the `useTime` sways in `CompassDial` and `SectionHeader` never go through a declarative prop, and the wheel's infinite rotation in `HeroCaptain` would keep turning. Scroll-linked `MotionValue` bindings (the NavBar progress line) are bindings rather than animations, so they need `motion-reduce:hidden` instead.

**Navbar offset.** Every `<section>` carries `scroll-mt-20`. The navbar is fixed at 64 px, so without it `scrollIntoView` tucks each section title behind the bar.

### 3. Typography — one family, three roles

Two fonts load via `next/font/google` in `layout.tsx` (self-hosted, no external requests, no CLS): **IBM Plex Sans** and **IBM Plex Mono**. Hierarchy comes from weight and tracking, not from switching families:

| Role | Treatment | Tailwind |
|---|---|---|
| Title | Plex Sans 600, tracking `-0.03em`/`-0.035em` | `font-display font-semibold` |
| Body | Plex Sans 400, 18px, leading 1.7 | `font-sans` |
| Meta | Plex Mono, uppercase, tracking `0.14em`, 11px | `.meta` (component class) |

The mono is the site's only "tech" signal — section numbers, stack tags, labels. Keeping it rare is what makes it work. `--font-display` is a separate token that currently points at Plex Sans; it exists so a display face can be reintroduced in one line without touching components.

An earlier pass used Instrument Serif for titles and was rejected as too faint — it ships in a **single weight (400)**, with no bold available. Check the weight range in `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json` before proposing any font.

## Shared components

- `Reveal.tsx` — the animation spec (above).
- `MotionRoot.tsx` — `MotionConfig reducedMotion="user"` around the whole public site. Mounted in `PortfolioApp`; without it Framer ignores `prefers-reduced-motion` entirely.
- **The hero fits the screen on desktop.** From 1024 px, everything down to the chronograph must read without scrolling, down to a ~600 px-tall viewport (a 1366×768 laptop leaves ~660). The h1 is `clamp(30px, min(9vw, 9svh), 92px)`, the vertical margins and the compass dial are `svh`-based clamps capped at their original values, so large screens are unchanged. Below 1024 px text and captain stack and the hero scrolls; those clamps are `lg:`-only. Adding a line to the hero means re-measuring at 1024×643 and 1280×600.
- `sub/HeroCaptain.tsx` — the hero's right column, and the heart of the pirate theme: the painted captain avatar (`public/pirate/capitaine.png`), its bottom faded with `mask-image` instead of cut flat, standing in front of the slowly turning ship's wheel, with `HeroOrbit` inside it. The avatar is `z-[2]` and the orbit container has **no** `z-index` on purpose: a z-index there would create a stacking context and every icon would land on the same side of the avatar. 380 px tall below 1024 px, where it sits **above** the text (`order-*`; the text stays first in the DOM); beside it on desktop, `min(620px, 100svh − 7rem)` tall and vertically centered against the text (stretched to the text height, the bottom-anchored avatar slid away from the top-anchored wheel). The 7rem is the navbar plus the section's `lg:py-6` in `PortfolioApp`: change one, change the other. It keeps the old column's `--brand-veil` radial and `rounded-t-[2rem]`. Shadows are `drop-shadow(var(--shadow))`, which follows the cut-out silhouette.
- `sub/ExperienceCounter.tsx` — a **chronograph**, sitting at the foot of the hero's main column where the stats row used to be: `4ans 03j 23h 10min 02,6s`, ticking. It takes an optional `dial` (the hero passes `CompassDial`) and lays out a grid: from 640 px the dial sits right of both lines; on a phone it sits beside the label and the readout gets the full width below. The readout's `cqw` is measured on its own grid cell, not the root (which now includes the dial). A third grid row, `extra`, takes `children` under the readout — the hero passes its social icons there, so they sit left of the compass (which spans all three rows from 640 px) instead of adding a line below the block.
  - **One line, never two.** That is a reading rule, not a layout preference — a watch does not wrap its dial. Hence `flex-nowrap` + `whitespace-nowrap`, and a `clamp(28px, 4.5vw, 68px)` sized so the run always fits: the readout measures ~6.3× the font size, which stays under the column width from a 375 px phone up to 1512 px. Making it bigger overflows before it looks better. The row itself is `flex-wrap` so the icons drop below on a very narrow screen rather than pushing the digits out of frame.
  - **The only other text is the title**, « Années d'expérience · en mer depuis {année} » (the year is read from the start date, so it can never contradict the readout). Row labels, the full start date and the year ordinal were all removed on request; every extra word pulled the block away from being a display.
  - **No months field.** Days therefore run 0–365, counted from the anniversary of the start date. A watch has no month register between years and days, and the field spent most of its life showing `0`. The trade: in June it reads `4ans 287j`, not `4ans 9mois 14j`.
  - Only the **years** go through `date-fns` (`differenceInYears` / `addYears`) — they alone depend on the calendar (leap years, and 29 February having no anniversary most years). Everything below is plain arithmetic on the millisecond remainder, deliberately: under a year a chronograph counts elapsed time, and a day is always 24 h.
  - Every field below years is **zero-padded**, the years are not. That is not cosmetic: the run is measured in `em` and a value going 9 → 10 widens its group; the years stay bare because they are what you read first and `04ans` reads like a countdown.
  - The origin is `site_settings.experience_start_at`, edited from the admin profile form. Null hides the block; there is deliberately no fallback date, because a wrong seniority figure is worse than none.
  - The date is read and written in **UTC end to end** (`parseUtcDatetime` in the profile action, `toDatetimeLocal` in the form, `getUTC*` in the component). `datetime-local` sends a zoneless string: parsed without an explicit `Z` it lands in the *server's* zone, so the same save from localhost and from Vercel stored two different instants, and each re-save shifted the date again. Guinea is UTC+0, so UTC is also the true signing hour.
  - Two phases: a 1.8 s count-up from 0 on mount (every field spins), then the live tick at 50 ms — the last rank is tenths, which change every 100 ms. State **must** start at 0: the hero is prerendered, so a value read from `Date.now()` at render time is a guaranteed hydration mismatch. Month names (used only by the `sr-only` sentence) are a hardcoded French array rather than `Intl`, because that string is server-rendered then hydrated and two ICU builds disagreeing on it is enough to fail hydration.
  - The readout is `aria-hidden` with an `sr-only` sentence beside it: tenths changing 20×/s is noise to a screen reader, and an `aria-live` there would announce every one of them.
- `sub/ProjectImage.tsx` — progressive de-blur on load. Sets `filter` **inline** on purpose: Tailwind's `blur-*` routes through `--tw-blur`, declared `@property { syntax: "*" }`, which animates discretely and cannot interpolate; and written as an arbitrary class the minifier collapsed `blur(0px)` to `blur()`.
- `WaveRule.tsx` — the swell line, the only divider left: once below the hero, once above the footer credits. A 1.5 px stroke in `--line-strong`, decorative and `aria-hidden`. The wavelength is **fixed** (the path is drawn in pixels over 2400 px and the SVG crops it, no `viewBox`) so the waves keep their shape on every screen width. It enters with a left-to-right `clip-path` wipe, not `scaleX`, which would squash the waves mid-animation. It replaced `FlagRule`, the tricolor bar, removed from the screens at the owner's request.
- `SectionHeader.tsx` — mono number + label + title + optional intro + optional illustration. Every section below the hero uses it; the numbers (`01`–`04`) are manual, so renumber if you reorder sections. A pirate illustration passes `display: { mobile, desktop }` (shown at every width, under the text on a phone), an optional fixed `tilt`, and `float` for the bottle.
- `main/Projects.tsx` — the first published project is the **featured** one (NmaPhoto): a centered poster on desktop (screenshot in a `BrowserFrame` pinned on the treasure map `/pirate/carte.png`, the award as a red wax `Seal`, a `facts` grid below), a phone on the map on mobile (`imageMobileUrl`, falling back to `imageUrl`). The rest are alternating showcases grouped by `kind`: `employer` (« Réalisés chez Netsen Group »), `client`, then `personal`; numbering is continuous across groups. The intro never states a project count — it changes. Screenshots live in `public/projets/*.webp`.
- `main/Journey.tsx` — the Parcours section, a ship's log: one row per `experiences` row, the stop number derived from the order (`Escale 06 · en cours` … `Port de départ`), never stored. Square marker: brand red for the current job, ink for a job, flag green for training (a graphic, so 3.72:1 is fine).

## Content location

Skills carry **no self-rated percentage** — that system was removed deliberately, so adding a competency never requires inventing a number. Don't reintroduce it.

Projects, skills, settings and the journey (`experiences`, admin tab « Parcours », migration `drizzle/0005_parcours.sql`, which also inserts the six stops from the CV) come from the **database**. Section copy (titles, intros) is hardcoded **inside its component**, not in a shared data file. Older note: `PROJECTS` in `main/Projects.tsx`, `CATEGORIES` in `main/Skills.tsx`, `STATS`/`STACK`/`SOCIALS` in `sub/HeroContent.tsx`, `EMAIL`/`LINKS` in `main/Footer.tsx`. The old `src/constants/index.ts` and `utils/motion.ts` were deleted along with the components that used them.

Projects carry `kind` (`personal` | `employer` | `client`), `context`, `contribution`, `award`, `facts` (`"Libellé : valeur"`, one per line in the admin form) and `imageMobileUrl` — migration `drizzle/0007_projets_vitrine.sql`. **Run it before deploying the code**: the public query selects those columns, so the page 500s against an un-migrated database. `scripts/refonte-maroc.ts` writes the matching content (hero, journey summaries, skills, the five projects; old projects are unpublished, never deleted). It refuses a non-local `DATABASE_URL` without `REFONTE_CONFIRM=1`. Facts and metrics in that content are the owner's own — never invent user counts or performance figures.

`hero_stats` and `hero_stack` are gone: the chronograph took the stats row and the captain's orbit took the stack column, and migration `drizzle/0006_freezing_blade.sql` dropped both tables once the redesign was deployed.

The hero's seniority origin is **not** in a component: it is `site_settings.experience_start_at`, set from the admin profile form (migration `drizzle/0004_*.sql`). It is a `timestamp with time zone`, not a `date`, because the counter shows hours, minutes and seconds — a `date` column would pin them to midnight forever.

Images and the CV live in `public/` and are referenced by absolute path (`/next.png`, `/cv/CV_Yattara_Aboubacar.pdf`). Note the mixed-case extensions on project screenshots (`.PNG`) — they matter on case-sensitive filesystems.

## Gotchas

- **`react-icons` v5 mixes Heroicons generations.** `react-icons/hi` is v1 (`HiMail`, `HiExternalLink`), `react-icons/hi2` is v2 (`HiEnvelope`, `HiArrowUpRight`). A wrong-generation name imports as `undefined` and fails at render, not at typecheck. Verify with `node -e 'console.log(typeof require("react-icons/hi2").HiEnvelope)'`.
- **Framer Motion v12 types `ease` as a tuple.** Import `EASE` from `Reveal.tsx` rather than writing a bare array literal, which fails typecheck under `strict`.
- **`position: sticky` needs `overflow-x: clip` on `html, body`, not `hidden`.** With `hidden` on both, `body` becomes a scroll container that never scrolls, so every `sticky` element attaches to it and never sticks — silently. Don't turn it back into `hidden`.
- **`scaleX` animations need `origin-left`**, otherwise bars grow from the center. The NavBar reading-progress line depends on this.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
