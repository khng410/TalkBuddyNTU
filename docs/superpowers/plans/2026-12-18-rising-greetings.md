# Rising Greetings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** About 100 greetings, one per language, rise one bubble at a time through the home page sky.

**Architecture:** A word list file, a small client component that releases one random greeting on a timer and removes it when its CSS animation ends, and one keyframe. Everything runs in the visitor's browser.

**Tech Stack:** Next.js (read `node_modules/next/dist/docs/` first, per `AGENTS.md`), React, Tailwind, vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-rising-greetings-design.md`

## Global Constraints

- At most 8 bubbles at once; a new one about every 1.2 s.
- Reduced motion: nothing rises. Hidden tab: no new bubbles.
- Decoration only: `aria-hidden`, `pointer-events-none`, not in the tab order.
- The five existing bubbles in `hero.tsx` are not changed.
- No tapping, speech, labels or translations.
- Commit only when the owner asks; work on a branch, not `main`.

## Review Focus

- The same greeting must not be on screen twice at once.
- Leaving the page (unmount) must stop the timer and leave no stray timers.
- A tab hidden for a long time must not produce a burst of bubbles on return.
- Light and dark theme: the bubble text stays readable on the sky.
- A narrow phone: a bubble placed at the right edge must not overflow the page sideways.

---

### Task 1: The greeting list

**Files:**
- Create: `src/components/greetings.ts`
- Test: `tests/greetings.test.ts`

**Interfaces:**
- Produces: `export const greetings: string[]`

- [ ] **Step 1: Write the failing test** `tests/greetings.test.ts`: `greetings` has length 100; `new Set(greetings).size === 100`; every entry is non-empty and `=== entry.trim()`; none of the five existing bubble words (`Hello!`, `Xin chào!`, `こんにちは`, `你好`, `Bonjour`) is in it.
- [ ] **Step 2: Run** `npx vitest run tests/greetings.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Write `greetings.ts`**: 100 greetings, one per language, in each language's own script, short enough for one line in a bubble (about 12 characters at most).
- [ ] **Step 4: Run the test.** Expected: PASS.

### Task 2: The rising bubbles

**Files:**
- Create: `src/components/sky-words.tsx`
- Modify: `src/app/globals.css` (add `@keyframes sea-rise` and a `.sea-rise` class, inside the same `prefers-reduced-motion: no-preference` block style the file already uses), `src/components/hero.tsx`

**Interfaces:**
- Consumes: `greetings` from Task 1.
- Produces: `export function SkyWords(): JSX.Element`, rendered inside the greetings box in `hero.tsx`, before the five bubbles, no props.

- [ ] **Step 1: Write `SkyWords`** (`'use client'`). State: a list of `{ id: number; word: string; left: number; colour: string }`. One effect with a 1200 ms `setInterval`; each tick returns early if `document.hidden` or 8 are showing; otherwise adds a bubble with a random greeting not already showing, `left` between 0 and 70 (percent, so it cannot overflow), and a colour from the same five colour class strings `hero.tsx` uses (move that list to a shared constant in `hero.tsx` or copy the five strings, your call, no new file). The effect returns `clearInterval`, and does nothing when `matchMedia('(prefers-reduced-motion: reduce)').matches`. Each bubble removes itself from state in `onAnimationEnd`.
- [ ] **Step 2: Add `sea-rise`** in `globals.css`: about 7 s, `forwards`, from `translateY` at the bottom of the box with opacity 0, to full opacity at about 15%, to the top of the box at 85%, to opacity 0 at 100%.
- [ ] **Step 3: Render `<SkyWords />` in `hero.tsx`** inside the greetings box, wrapped in an `aria-hidden` `pointer-events-none absolute inset-0 overflow-hidden` div.
- [ ] **Step 4: Verify.** Run `npx tsc --noEmit` (no output), `npm run lint`, `npx vitest run tests/greetings.test.ts`. Then run `npm run dev` and watch http://localhost:3000 for 30 s: bubbles rise one by one, never more than 8, none repeat on screen at once, the five originals are unchanged, a phone-width window has no sideways scroll, light and dark themes both read well. Turn on "reduce motion" in the system settings and confirm nothing rises. Stop the dev server afterwards.

### Task 3: Record the decision

**Files:**
- Modify: `docs/decisions.md`

- [ ] **Step 1: Add row 185** to the table: the home sky shows about 100 greetings rising one at a time; a browser-side timer chosen over pure CSS (different every visit, about 8 elements, not 100) and over cycling the five bubbles; no speech or tapping, because the owner wanted only the feeling of many languages and dropped speech on 2026-12-18. Match the format of rows 182 to 184.
