# Living Sea (part 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the sea on the signed-in screens: scenery that follows Nha Trang time, the gull Gió, a booking moment, a livelier class list and a reef shop, ready by 2026-12-17.

**Architecture:** The pure rules (time of day, seat wording, which animal) live in `src/lib/sea.ts` and are unit-tested. A small client component writes `data-sea` on `<html>`; all scenery reads CSS variables from it. All drawings are inline SVG, all motion is CSS.

**Tech Stack:** Next.js 16.5.1, React 19, Tailwind 4, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-14-living-sea-design.md`. Part 2 (video room, points pearls, finished class, My classes, class page, home first view) gets its own plan after 18/12.

## Global Constraints

- Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- No database changes, no new rules, no new dependencies.
- Only scenery changes with the time; text, buttons and positions stay.
- Time of day (Nha Trang, UTC+7): dawn 05–08, day 08–17, sunset 17–19, night 19–05. Dark theme is always night.
- Every animation is CSS, so the existing `prefers-reduced-motion` block stops it.
- Decorative art has `aria-hidden="true"` and never takes clicks (`pointer-events-none`).
- All art is our own. Names on screen are English; the gull is **Gió**.
- After each task: `npx vitest run tests/sea.test.ts tests/theme.test.ts`, `npm run lint`, `npm run build` pass. Full `npm test` (erases the local database) once, in Task 6.
- Stay on `feature-branch`. Do not push. Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- A device set to another time zone still shows Nha Trang's time of day (test in Task 1).
- `?sea=anything-else` is ignored, not applied (test in Task 1).
- A class with more people than seats, or none left, says "Full", never "-1 of 5 left" (test in Task 3).
- Typing `?booked=1` on a class you have not booked shows no celebration (checked in Task 4).
- A shop item the owner added with an emoji we have not drawn still shows that emoji (test in Task 5).

---

### Task 1: Time of day

**Files:** Create `src/lib/sea.ts`, `src/components/sea-clock.tsx`, `tests/sea.test.ts`. Modify `src/app/globals.css` (the `.sea-scene` variables), `src/app/layout.tsx`.

**Interfaces:**
- Produces: `type SeaPhase = 'dawn' | 'day' | 'sunset' | 'night'`; `seaPhase(now: Date): SeaPhase`; `asPhase(value: string | null): SeaPhase | null`; `<SeaClock />` (renders nothing, sets `document.documentElement.dataset.sea`).

- [ ] **Step 1: Write the failing test** in `tests/sea.test.ts`

```ts
import { expect, test } from 'vitest';
import { asPhase, seaPhase } from '../src/lib/sea';

const at = (vn: string) => new Date(`2026-12-14T${vn}:00+07:00`);

test('the sea follows the clock in Nha Trang', () => {
  const cases = [['04:59', 'night'], ['05:00', 'dawn'], ['07:59', 'dawn'], ['08:00', 'day'], ['16:59', 'day'], ['17:00', 'sunset'], ['18:59', 'sunset'], ['19:00', 'night']] as const;
  for (const [time, phase] of cases) expect(seaPhase(at(time)), time).toBe(phase);
  // the same instant written for another time zone
  expect(seaPhase(new Date('2026-12-14T10:30:00Z'))).toBe('sunset');
});

test('only the four known names can be asked for', () => {
  expect(asPhase('sunset')).toBe('sunset');
  expect(asPhase('storm')).toBeNull();
  expect(asPhase(null)).toBeNull();
});
```

- [ ] **Step 2:** `npx vitest run tests/sea.test.ts` fails: cannot find `../src/lib/sea`.
- [ ] **Step 3:** Implement the two functions in `src/lib/sea.ts` (no `server-only`; the hour is `(now.getUTCHours() + 7) % 24`, Vietnam has no summer time).
- [ ] **Step 4:** Run the test: PASS.
- [ ] **Step 5:** `SeaClock` (client): in an effect, take `asPhase(?sea=)` and keep it in `sessionStorage` so it survives clicking around; otherwise `seaPhase(new Date())`; repeat every 60 s. Render it in the layout inside `<Theme>`.
- [ ] **Step 6:** In `globals.css`, keep `.sea-scene` as the day values, add `[data-sea='dawn'] .sea-scene` and `[data-sea='sunset'] .sea-scene` and `[data-sea='night'] .sea-scene`, and change the dark rule to `html.dark .sea-scene` with the night values (higher specificity, so it wins). Rename the selector's use so both the home scene and the new strip carry `.sea-scene`. `--sky-text` must reach 4.5:1 on both sky colours in every phase.
- [ ] **Step 7:** In a browser, `/about?sea=dawn|day|sunset|night` shows four skies; dark theme shows night. Checks pass. Commit `Make the sea follow the time of day`.

### Task 2: Gió, the sea strip and the shore

**Files:** Create `src/components/gull.tsx`, `src/components/sea-strip.tsx`. Modify `src/app/layout.tsx`, `src/components/empty.tsx`, `src/app/loading.tsx`, `src/app/not-found.tsx`, `src/app/globals.css`.

**Interfaces:**
- Consumes: `.sea-scene` variables and the `sea-wave`, `sea-drift`, `sea-bob`, `sea-sway` classes.
- Produces: `<Gull pose="wait" | "fly" | "cheer" className? />`; `<SeaStrip />`; `<Shore />` (both exported from `sea-strip.tsx`).

- [ ] **Step 1:** Draw `Gull`: a plump white gull, grey wings, coral beak, readable at 48 px in light and dark. `wait` stands, `fly` flaps (`sea-flap`), `cheer` hops with wings up.
- [ ] **Step 2:** `SeaStrip`: `.sea-scene`, 64 px high on phones and 96 px from `md`, full width: sky gradient, sun (a moon in night), two clouds, two wave layers, one gull, one small boat. No text in it. `Shore`: sand edge with a shell, a starfish and two coral branches, 40 px high.
- [ ] **Step 3:** In the layout, render `SeaStrip` under the header and `Shore` above the footer only when `user` is set (the home page has its own sea). `ToTop` and the room's `.notices` must not be covered.
- [ ] **Step 4:** `Empty` shows `Gull pose="wait"`; `loading.tsx` shows `Gull pose="fly"` over a wave; `not-found.tsx` shows the waiting gull. `Mark` stays in the logo only.
- [ ] **Step 5:** At 375 px the class list's first card starts in the first screenful. Checks pass. Commit `Add Gió and the sea on signed-in pages`.

### Task 3: Class list

**Files:** Create `src/components/animals.tsx`. Modify `src/lib/sea.ts`, `tests/sea.test.ts`, `src/app/meetings/page.tsx`.

**Interfaces:**
- Produces: `seatsLeft(seats: number, taken: number): string`; `type Animal = 'turtle' | 'fish' | 'crab' | 'dolphin' | 'whale' | 'octopus'`; `animalFor(language: string): Animal`; `<SeaAnimal kind={Animal} className? />`.

- [ ] **Step 1: Failing test**

```ts
test('seats left is never negative', () => {
  expect(seatsLeft(5, 3)).toBe('2 of 5 left');
  expect(seatsLeft(5, 5)).toBe('Full');
  expect(seatsLeft(5, 6)).toBe('Full');
});

test('each language has its own animal, however it is typed', () => {
  expect(animalFor(' english ')).toBe('dolphin');
  expect(animalFor('Japanese')).toBe('fish');
  expect(animalFor('Chinese')).toBe('turtle');
  expect(animalFor('Korean')).toBe('crab');
  expect(animalFor('French')).toBe('octopus');
  expect(animalFor('Swahili')).toBe('whale');
});
```

- [ ] **Step 2:** Run: FAIL, not exported. **Step 3:** implement. **Step 4:** Run: PASS.
- [ ] **Step 5:** Draw the six animals in `animals.tsx` in the style of `icons.tsx` (64×64, filled, outline follows text colour).
- [ ] **Step 6:** In the list, fetch `seatsTaken(m.id)` for all meetings with `Promise.all`, pass `seatsLeft(...)` to `ClassFacts`, and put the animal in each card's top right corner; it bobs on card hover.
- [ ] **Step 7:** Checks pass. Commit `Give each class card its sea animal and the seats left`.

### Task 4: The booking moment

**Files:** Create `src/components/booked.tsx`. Modify `src/app/meetings/[id]/actions.ts` (`confirm`), `src/app/meetings/[id]/page.tsx`, `src/app/globals.css`.

**Interfaces:**
- Consumes: `Gull`; `act(back, run, next)` from `src/lib/web.ts`.
- Produces: `<Booked />`.

- [ ] **Step 1:** `confirm` passes ``next = `${page(id)}?booked=1` `` to `act`. `tests/` cover `confirmBooking`, not this redirect, so no other change.
- [ ] **Step 2:** `Booked`: a `SuccessBanner`-like card, `role="status"`, "You're aboard! See you in class.", a boat dropping into water with three splash drops (CSS, about 1.2 s, once) and `Gull pose="cheer"`. It stays in the page flow, so it covers no button.
- [ ] **Step 3:** The page renders it only when `searchParams.booked` is set **and** `open && mine?.status === 'joined'`.
- [ ] **Step 4:** In a browser: book and confirm shows it; `?booked=1` on a class not booked shows nothing; with reduce motion it appears still. Checks pass. Commit `Celebrate a confirmed booking`.

### Task 5: Reef shop

**Files:** Create `src/components/shop-art.tsx`. Modify `src/lib/sea.ts`, `tests/sea.test.ts`, `src/app/shop/page.tsx`.

**Interfaces:**
- Consumes: `SeaAnimal`, `Gull`.
- Produces: `drawnLook(look: string): Animal | 'wave' | 'star' | 'ticket' | null`; `pointsShort(price: number, balance: number): number`; `<ShopArt look={string} />` (drawing when known, else the emoji).

- [ ] **Step 1: Failing test**

```ts
test('known emoji get our drawings, others stay as they are', () => {
  expect(drawnLook('🐬')).toBe('dolphin');
  expect(drawnLook('🐢')).toBe('turtle');
  expect(drawnLook('🌊')).toBe('wave');
  expect(drawnLook('⭐')).toBe('star');
  expect(drawnLook('🎟️')).toBe('ticket');
  expect(drawnLook('🦄')).toBeNull();
});

test('how many more points an item needs', () => {
  expect(pointsShort(120, 90)).toBe(30);
  expect(pointsShort(40, 90)).toBe(0);
});
```

- [ ] **Step 2:** Run: FAIL. **Step 3:** implement both (strip the U+FE0F variation selector before matching). **Step 4:** Run: PASS.
- [ ] **Step 5:** Shop page: drop the outer "Student shop" card title when there is only one shop; points shown with `PearlIcon`; each item is a tile on a reef (water gradient, sand base). A frame item previews the gull inside its colour with the name underneath, so it no longer looks like a text box. When `pointsShort > 0`, show "Need N more points" under a disabled buy button. The server still checks the price.
- [ ] **Step 6:** The header `Name` keeps the emoji avatar (unchanged in part 1). Checks pass. Commit `Turn the shop into a reef`.

### Task 6: Walkthrough and notes

**Files:** Modify `docs/decisions.md`; screenshots in `docs/nop-bai/anh/`.

- [ ] **Step 1:** `npm test`, `npm run lint`, `npm run build` all pass (start local Supabase as in the memory note; move `supabase/.temp/rest-version` aside and restore it).
- [ ] **Step 2:** With made-up people on the local copy, walk home, class list, class page, booking, shop, My classes, one admin page, empty and not-found: at 375 px and 1440 px, light and dark, and reduce motion. Fix what overlaps or is unreadable.
- [ ] **Step 3:** Retake the list and shop screenshots, log any new decisions, commit `Retake screenshots with the living sea`. Tell the owner it is ready and ask before publishing.
