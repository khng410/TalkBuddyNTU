# Hero Sea Animals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seven newly drawn sea animals live in the home hero's water, at the surface and on the sand.

**Architecture:** One new file holds seven small inline-SVG drawings and a `HeroAnimals` component that places and animates them with CSS. `hero.tsx` renders it once in the water strip.

**Tech Stack:** Next.js (read `node_modules/next/dist/docs/` first, per `AGENTS.md`), React, Tailwind, plain CSS keyframes.

**Spec:** `docs/superpowers/specs/2026-12-18-hero-sea-animals-design.md`

## Global Constraints

- Seven animals: jellyfish, seahorse, pufferfish, manta ray, shark (big, friendly: smile, no teeth showing), sea otter, lobster.
- Flat style like `Fish` in `src/components/ocean-scene.tsx`: one fill colour, a tiny dark eye (`#0b2a42`); light and dark themes both read well.
- Shark is the biggest animal: about 18rem long on desktop, about 8rem on a phone.
- Phone shows only the shark, jellyfish, otter and lobster; the other three are `hidden md:block`.
- Motion only inside `@media (prefers-reduced-motion: no-preference)`; otherwise each animal rests at a fixed, visible spot.
- `aria-hidden`, `pointer-events-none`; inline SVG and CSS only, no images, no dependencies, no server work.
- Do not touch `animals.tsx`, the rising greetings, the seagull, the boat, the plants or the two existing fish.
- Work on a new branch, not `main`; commit and push only when the owner asks.

## Review Focus

- Dark theme: a drawing whose fill is close to the water colour disappears; every animal must stay visible in both themes.
- A phone-width window: the big shark must not overflow the page sideways or cover the sign-in button.
- Reduced motion: all visible animals rest in sensible, non-overlapping spots.
- The animals must not sit on top of each other for long: paths and depths differ.
- The page must not scroll sideways because an animal moved past the edge (clip inside the strip).

---

### Task 1: The seven drawings

**Files:**
- Create: `src/components/hero-animals.tsx`

**Interfaces:**
- Produces: `export function Jellyfish`, `Seahorse`, `Pufferfish`, `Manta`, `Shark`, `Otter`, `Lobster`, each `({ className, colour }: { className: string; colour: string }) => JSX.Element`, an `absolute` `<svg>` with its own `viewBox`, `style={{ fill: colour }}`, a `#0b2a42` eye, drawn facing left like `Fish`.

- [ ] **Step 1: Write the seven components.** Simple filled paths, no outlines; add a lighter belly or fin shape with `fill-opacity` where it helps; the shark has a curved smile line (stroke `#0b2a42`, `fill="none"`), a dorsal fin and a tail, and a wide viewBox (about `0 0 120 48`) so it reads as the long animal.
- [ ] **Step 2: Check** `npx tsc --noEmit` and `npm run lint` print no errors.

### Task 2: Placement, motion and the hero

**Files:**
- Modify: `src/components/hero-animals.tsx` (add `HeroAnimals`), `src/app/globals.css`, `src/components/hero.tsx`

**Interfaces:**
- Consumes: the seven drawings from Task 1.
- Produces: `export function HeroAnimals(): JSX.Element`, no props, an `absolute inset-0 overflow-hidden` wrapper meant to sit inside the water strip div in `hero.tsx`.

- [ ] **Step 1: Write `HeroAnimals`**: one wrapper per animal, positioned as in the spec table (bottom and left in percent so one list serves phone and desktop): jellyfish mid-depth, seahorse near the plants (left side), pufferfish shallow, manta deeper, shark deepest and widest, otter at the wave line (top of the strip, rocking), lobster on the sand. Colours: a different warm or cool colour each, readable on both the light and dark water (check both in Step 4). Sizes: shark `w-32 md:w-72`, others 3 to 6rem. Pufferfish, manta and seahorse get `hidden md:block`.
- [ ] **Step 2: Add the keyframes** to `globals.css` inside the existing no-preference block style: swimmers cross the strip with `sea-drift`-style `translateX` at different durations and delays (shark slowest at about 50 s, manta about 40 s, pufferfish about 28 s); jellyfish uses a slow `translateY` bob with a gentle scale pulse; otter reuses `sea-bob`; lobster a short `translateX` back and forth about 8 s. Flip swimmers going right with `-scale-x-100` on a wrapper. At rest (reduced motion) each animal sits at the `left` and `bottom` it was given.
- [ ] **Step 3: Render** `<HeroAnimals />` in `hero.tsx` inside the water strip div (the `h-28 ... md:h-[clamp(10rem,26svh,15rem)]` one), just before the `overflow-hidden` plants container so the plants draw in front.
- [ ] **Step 4: Verify.** `npx tsc --noEmit` and `npm run lint` print no errors. Run `npm run dev`; in the browser at http://localhost:3000 check, and fix whatever fails: all seven visible at desktop width; four at phone width (about 390px) with no sideways scrolling (`document.documentElement.scrollWidth <= clientWidth`, ignoring the 7px that was there before this work); the shark is clearly the biggest and smiling; light and dark theme (the moon button in the header) both show every animal; with the system "reduce motion" setting on, nothing moves and nothing overlaps. Stop the dev server afterwards.

### Task 3: Record the decision

**Files:**
- Modify: `docs/decisions.md`

- [ ] **Step 1: Add row 186** after row 185, same columns as row 185: seven newly drawn animals in the home water, at the surface and on the sand, with the shark made big at the owner's request; new drawings over reusing the six on the class pages because the owner asked for new ones; Claude chose the seven animals; cost if wrong: drawings are Claude's judgment and are reviewed by eye, so a drawing the owner dislikes is replaced in `hero-animals.tsx`.
