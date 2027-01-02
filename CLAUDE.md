# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal portfolio site for Mizarie — a Full-Stack Engineer, UI/UX Designer, and Illustrator. The site showcases software engineering projects, UI/UX work, and illustration/graphic design.

## Tech Stack

- **Framework:** Next.js 16 (App Router), TypeScript strict mode
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion (scroll animations, `useScroll`, `useTransform`, `whileInView`, `staggerChildren`)
- **Backend/Auth:** Supabase via `@supabase/ssr`
- **Deployment:** Vercel (serverless monorepo, no separate backend)

## Commands

```bash
npm run dev    # start dev server (localhost:3000)
npm run build
npm run lint
npm test       # node --test unit tests (src/lib/*.test.ts)
```

## Architecture

**Server-first, monorepo serverless:**
- All Supabase communication goes through Next.js Server Actions in `app/actions/` — no separate API backend.
- React Server Components (RSC) are the default. `'use client'` is used **only** for components that wrap Framer Motion animations or require UI interactivity.

**Two apps in one:**
- Public portfolio (`src/app/*` site routes) — the design-system rules below apply here.
- Admin CMS at `src/app/admin/` — auth-gated dashboard (`(dashboard)/` route group) covering works, gallery, experience, skills, organizations, certificates, testimonials, contact messages. Plain/utilitarian UI (slate palette) — the design rules below do NOT apply to admin screens.

**Supabase clients (`src/lib/supabase/`):** three variants — `client.ts` (browser), `server.ts` (RSC/Server Actions, user-scoped via cookies), `service.ts` (service-role key, bypasses RLS — admin-only mutations, never use in public-facing code paths).

**Admin auth:** no `middleware.ts`; each `(dashboard)/layout.tsx` calls `supabase.auth.getUser()` server-side and `redirect()`s to `/admin/login` if unauthenticated.

## Design System & UI Rules

**Direction:** clean, modern and cheerful. The whole site is one sky: white page, navy ink, clouds, sun by day and moon by night. Not neo-brutalist (no hard offset shadows, thick black borders, stickers or rainbow blocks) and not generic SaaS cards.

**Colour and type** (tokens in `src/app/globals.css`):
- White/navy base, `yellow` for the main action, other palette colours only as small accents (logo tiles, tool pills). The CMS `color_class` is used that way too.
- Gabarito for headings, Plus Jakarta Sans for text. Sentence case everywhere; no all-caps labels, no small label above a heading.

**The sky** (`src/components/hero/Sky.tsx`, `Sky.module.css`):
- Day and night are one animated CSS number, `--night` (0 → 1), set by the `.time` class. New sky elements should read it instead of using `dark:`. Everything that touches the sky changes at the same pace, `--dusk` in `globals.css` (page, `bg-cream`, fields, and the 3D character, who reads `--night`), otherwise a seam shows between the clouds and the page. Ink and glass (`--color-ink`, `--color-muted`, `--color-glass`) cross over quickly in the middle of it.
- Home has the full parallax hero with the 3D character. Every other page starts with `PageHeader` (`src/components/ui/PageHeader.tsx`): the same sky, short, with the character doing something that fits the page (`PageCharacter`).
- Every page ends with the same `Footer`: the page hangs into a sunset as a ceiling of clouds, with the invitation (`sections/Contact.tsx`) in it.
- Cloud banks that touch the page use the `low` drawing: its lower edge is empty, so it needs no fade.
- The character is real 3D drawn like anime (2.5D): flat colours in two tones, ink lines, no realistic materials (`toon.ts`). New props use the same shader through `props.ts`; what he does on a page is an act in `acts.ts`.
- In the home act he jumps with the tools of the three tracks: a pencil and a laptop in his hands, seven more around him (`kit` in `acts.ts`, one place for wide and one for upright screens). Everything there follows the scroll, so it also runs backwards.
- Clicking him on the home page gives a reaction (`pokable` in `acts.ts`, one list per spot): his head says ouch, after a few clicks in a row it spins, his body is ticklish. The bubble and the button hang on the top of his hair (`stage.at`), so they move with him. A new reaction is a face in `FACES` and a line in `REACTIONS`.
- The lanyard on the home page (`src/components/lanyard`) uses the same shader. The card hangs from a swivel: its rotation never reaches the strap, which only gets a small tug while the card spins.
- The model comes from `tools/character` (see its README, also for the stills shown before the 3D is ready).

**The three tracks:** the site is about Code (full-stack), Design (UI/UX and illustration) and Data. `src/lib/tracks.ts` is the one place that knows them.
- Every project category points to a track (`project_categories.track`, set in the admin). `TrackTabs` shows the tracks, the finer category is the small label on a card.
- `projects.featured` (the star in the admin list) puts a project on the home page and on top of `/works`; `showcase()` lets the tracks take turns.
- Project titles are English, sentence case. The first picture of a project is its cover, the others appear in the design gallery. Covers are 1600×900 on one flat palette colour: charts drawn from the real numbers in the paper for data (navy ink, white and one accent, one result named), 3D mockups filled with the real screens and artwork for code and design. Keep the subject in the middle, `/works` crops some cards almost square.
- `/works` keeps tab, category and page in the address, so Back returns to the same place.

**Layout:**
- Work is shown uncovered with the words underneath (`ProjectCard`, a link to the project page), in rows of uneven widths on `/works`. The design gallery is a masonry of pictures in their own proportions.
- Every dialog is `Modal` or `Lightbox` from `src/components/ui/Modal.tsx` (a native `<dialog>`, rendered inside `<AnimatePresence>`). Don't build new overlays by hand.
- Lists such as experience and education are open rows with hairlines, not filled cards.
- CVs: `profile.cvs` is an ordered list of `{label, url, track}`, edited in the admin (`contact/CvList.tsx`). Read it through `listCvs()` (`src/lib/cvs.ts`) and show it with `CvDownload`: one CV downloads right away, several open a dialog. `cv_url` always holds the first one.

**Motion** (Framer Motion for the page, plain three.js for the character and the lanyard):
- Headings reveal word by word (`AnimatedText`), content fades in on scroll (`ScrollReveal`).
- `margin` in `viewport`/`useInView` needs both axes (`"-80px 0px"`): one value also cuts the sides, and things at the edge of a phone never appear.
- Respect `prefers-reduced-motion`, and stop rendering 3D when it is off screen.
- The home page goes hero, about, works, tools, testimonials. A paper plane (`animations/Flight.tsx`) flies from section to section with the scroll.
- `ui/Curtain.tsx` is both the splash (on entering the site and on every refresh, CSS only, a click or key skips it, none after the Back button) and the change of page: clouds close, the page loads behind them, clouds open. It catches clicks on ordinary internal links by itself, so keep using `<Link>`. The 3D character waits for `introOver()`.
- Effects that follow the scroll are CSS scroll timelines in `globals.css` (`.rise`, `.inked`, `.pop`). A parent with `overflow-hidden` breaks them: use `overflow-clip`.

**Cursor:** real browser cursors (`public/cursor`, drawn by `node tools/cursor/draw.mjs`, set in `globals.css`), never a DOM element that follows the mouse. A small cloud that falls asleep when the mouse rests (`ui/Cursor.tsx`), his hand on everything clickable. In inline styles use `var(--cursor-grab, grab)`. Not in the admin, not on touch screens.

**Navigation** (`Navbar`, `MobileNav`, shared parts in `navParts.tsx`): floating frosted glass, no clouds. On desktop it is open and wide at the top of a page and draws together into a pill on scroll; on a phone it is a dock with labels (11px or more, targets 44px or more). One yellow highlight slides between the links.
