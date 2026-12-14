# Living Sea (part 2a): home first view and video room

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The top of the home page becomes the sea, and the video room gets a clearer, on-theme layout without changing what any control does.

**Architecture:** Presentation only. The hero reuses the `.sea-scene` variables and existing drawings. The room is rearranged with CSS around the same React tree, so a running call is never remounted.

**Tech Stack:** Next.js 16.5.1, React 19, Tailwind 4, LiveKit components, Vitest. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-14-living-sea-design.md` (part 2). Still later: points pearls, finished class, My classes, class page.

## Global Constraints

- Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- No database, server action, rule or dependency changes. Every button keeps its label and effect.
- Text on a sky uses `--sky-text` (tested at 4.5:1 in every phase). Dark theme is always night.
- All motion is CSS and looks complete under `prefers-reduced-motion`. Art is our own, `aria-hidden`, and takes no clicks.
- In the room, Mic, Camera and Leave are on screen without scrolling at 1366x650, 1440x800, 375x667 and 320x568. No sea strip in the room.
- After each task: `npx vitest run tests/sea.test.ts tests/theme.test.ts`, `npm run lint`, `npm run build` pass.
- Stay on `feature-branch`. Do not push. Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- The layout changing, or a tutor action re-rendering the page, must not reconnect the call (same token, same `LiveKitRoom` element).
- Seven students and a long chat scroll inside the side column; the page does not grow past the video.
- A shared screen is still readable in the narrower video column.
- The Vietnamese hero text is longer than the English and must not overlap the art at 320 to 1440 px.
- Sign-in stays visible in the first screen on a 375x667 phone.

---

### Task 1: The sea at the top of the home page

**Files:** Modify `src/components/home.tsx`, `src/app/globals.css`. Create `src/components/hero.tsx` if `home.tsx` would pass about 220 lines.

**Interfaces:** Consumes `.sea-scene` variables, `Gull`, `Boat`, `Cloud`, `Wave`, `sea-glide`/`sea-turn`. Produces nothing later tasks use.

- [ ] The first view is one full-width `.sea-scene`: sky with sun or moon and clouds, the five greeting bubbles floating, Gió gliding, a boat on the waves, sand at the bottom edge. `OceanScene` already hides the layout strip on this page.
- [ ] Title, lead and the EN/VI switch sit on the sky in `--sky-text`; the coral sign-in button keeps navy text.
- [ ] Tapping a bubble makes it pop and bounce once (CSS, `:active`/`:focus` only, no new state).
- [ ] Screenshots: `/?sea=dawn|day|sunset|night` at 375 and 1440, both languages, dark theme. Commit `Open the home page on the sea`.

### Task 2: Room layout

**Files:** Modify `src/app/meetings/[id]/room/page.tsx`, `room.tsx`, `chat.tsx`, `panel.tsx`, `src/app/globals.css`.

**Interfaces:** Produces classes `room-grid`, `room-stage`, `room-side`.

- [ ] From 1024 px: video in the left column, Chat (then Tutor controls) in a right column about 22rem wide, as tall as the video, scrolling inside; `main` widens to 80rem on this page only. Below 1024 px: stacked, as now.
- [ ] Replace `style={{ height: '70vh' }}` with a CSS height that leaves room for the header, title and buttons row, so the control bar is always on screen.
- [ ] Chat keeps its newest message in view when one arrives.
- [ ] Before joining, the preview is centred and the side column is not shown.
- [ ] Verify with local LiveKit, a tutor and a student as two headless Chrome profiles with fake camera and microphone: both see each other, chat arrives, a tutor action does not reconnect. Commit `Put chat and tutor controls beside the video`.

### Task 3: Room moments

**Files:** Modify `room.tsx`, `hand.tsx`, `panel.tsx`, `src/app/globals.css`.

- [ ] Before joining: Gió and "Ready to dive in?" above the preview, small enough that "Join class" stays on screen at 375x667.
- [ ] A raised hand: the student's button shows a small rolling wave; the tutor's row for that student is highlighted with a waving hand (keep the text `✋` for screen readers).
- [ ] The side column's titles get a wave line in the sea colours; the removed-from-class message shows the waiting Gió.
- [ ] Verify as in Task 2. Commit `Add the sea's small moments to the room`.

### Task 4: Walkthrough, screenshot and notes

**Files:** `docs/decisions.md`, `docs/nop-bai/anh/1-trang-chu.png`, `3-phong-hoc.png`, captions in `docs/nop-bai/mo-ta-san-pham.md` if now wrong.

- [ ] `npm test` (erases the local database), lint, build.
- [ ] Walk home and room at the four sizes above, light and dark, reduce motion; end a meeting, remove and let back a student, lock, screen share.
- [ ] Retake the two pictures with made-up people and drawn cameras, same file names and sizes. Commit `Retake the home and room screenshots`. Ask the owner before publishing.
