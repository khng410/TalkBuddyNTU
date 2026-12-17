# Room and class page (Part B) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The class page says when the room opens, a student who is early sees a waiting card, the browser `confirm()` boxes become in-app dialogs, and the tutor gets a status strip.

**Architecture:** Time and count rules live in one small pure file (`src/lib/room-clock.ts`) so they can be tested. Who is in the room comes from LiveKit inside the already-connected room (no database calls): the student's waiting card lives in `Room`; the tutor's strip reads a small React context that `Room` fills. The dialog is a new `radix-ui` component like `sheet.tsx`.

**Tech Stack:** Next.js (read `node_modules/next/dist/docs/` before touching pages, per AGENTS.md), `@livekit/components-react` (`useParticipants`), `radix-ui`, Tailwind/shadcn, vitest (node environment: no component tests, so components are checked by hand in Task 5).

**Spec:** `docs/superpowers/specs/2026-12-17-room-and-class-page-design.md`

## Global Constraints

- No database change, no new service, no new Supabase call. `mayJoin` in `src/lib/livekit.ts` stays the rule; the room opens 10 minutes before `starts_at`.
- Times are Vietnam time through `formatVN`/`clockVN` in `src/lib/time.ts`.
- The turnout rule is below 70% (`booked.length - absent.length < 0.7 * booked.length`, `src/lib/cancel.ts`), checked from minute 15 to minute 30 (`inTurnoutWindow`). The strip only shows a note; it never cancels.
- "End the meeting for everyone? This cannot be undone." keeps its wording; the per-student remove text stays `Remove ${name} from the class?`.
- Plain English; `role="status"` on the strip and the waiting card.
- Every decision and its reason goes in `docs/decisions.md` (owner's rule). Do not push or touch the live database without the owner's go.
- Branch: `room-part-b`, created from `decision-180` (it carries decision 180 and the design).

## Review Focus

- The user's computer clock is wrong: the page's first render uses the server's time (`serverNow`), and the server still refuses an early join, so a wrong clock can only show a banner, never let someone in (Task 2 by hand).
- Two tabs or a reconnect give the same person two LiveKit participants: they count once (Task 1 test).
- The tutor leaves mid-class: the waiting card must not cover students' video again once the tutor has been seen (Task 3).
- A tutor with nobody booked: strip reads "0 of 0 here" and shows no 70% note (Task 1 test).
- A student removed during the class leaves the booked count (comes from `state.students`; Task 4 by hand).

---

### Task 1: Time and count rules

**Files:**
- Create: `src/lib/room-clock.ts`
- Test: `tests/room-clock.test.ts`
- Modify: `src/lib/livekit.ts` (`mayJoin` uses `roomOpensAt`)

**Interfaces:**
- Produces:
  - `roomOpensAt(startsAt: string): number` (ms; start minus 10 minutes)
  - `startLabel(startsAt: string, now: number): string`
  - `countHere(bookedIds: string[], hereIds: string[]): number` (booked people also in `hereIds`, each once)
  - `turnoutNote(here: number, booked: number, minutesIn: number): string | null`

- [ ] **Step 1: Write the failing tests** in `tests/room-clock.test.ts`, start `2026-12-20T12:00:00Z`:
  - `roomOpensAt` is `2026-12-20T11:50:00Z` in ms.
  - `startLabel`: 12 minutes before → `Starts in 12 min`; 30 seconds before → `Starting now`; 3 minutes after → `Started 3 min ago`.
  - `countHere(['a','b','c'], ['a','a','x'])` is 1 (duplicate and non-booked ignored); `countHere([], ['a'])` is 0.
  - `turnoutNote(2, 5, 16)` is the sentence `Fewer than 70% are here. You may be able to cancel for poor turnout on the class page.`; `turnoutNote(4, 5, 16)` is null; `turnoutNote(0, 0, 16)` is null; `turnoutNote(2, 5, 10)` is null (before minute 15); `turnoutNote(2, 5, 31)` is null (after minute 30).
- [ ] **Step 2: Run** `npx vitest run tests/room-clock.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `src/lib/room-clock.ts` with the four signatures above, and replace the inline `start - 10 * 60_000` in `mayJoin` with `roomOpensAt(meeting.starts_at)`.
- [ ] **Step 4: Run** `npx vitest run tests/room-clock.test.ts tests/livekit.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** (`src/lib/room-clock.ts`, `src/lib/livekit.ts`, `tests/room-clock.test.ts`): "Put the room's opening time and head-count rules in one place".

### Task 2: The enter button knows the time

**Files:**
- Create: `src/app/meetings/[id]/room-door.tsx`
- Modify: `src/app/meetings/[id]/page.tsx` (the `isOpenToMe` button)

**Interfaces:**
- Consumes: `roomOpensAt` (Task 1), `clockVN`.
- Produces: `RoomDoor({ meetingId, startsAt, serverNow }: { meetingId: string; startsAt: string; serverNow: number })`, a client component.

- [ ] **Step 1: Implement `RoomDoor`.** State starts at `serverNow`, then a 1-second interval sets `Date.now()` (same pattern as `countdown.tsx`; no hydration mismatch because the first render uses the server's time). Before `roomOpensAt(startsAt)` it renders a disabled `Button` reading `Room opens at {clockVN(roomOpensAt)}` with the `Video` icon; from then on the existing "Enter the room" link, same classes as today.
- [ ] **Step 2: Use it in `page.tsx`** in place of the current `Button asChild` link, passing `serverNow={Date.now()}`.
- [ ] **Step 3: Check** `npx tsc --noEmit`. Expected: no errors. By hand in Task 5.
- [ ] **Step 4: Commit**: "Show when the room opens instead of a button that fails".

### Task 3: Waiting-for-tutor card

**Files:**
- Create: `src/app/meetings/[id]/room/waiting.tsx`
- Modify: `src/app/meetings/[id]/room/room.tsx` (new props, render the card), `src/app/meetings/[id]/room/page.tsx` (pass them), `src/app/globals.css` (card position, next to `.room-hello`)

**Interfaces:**
- Consumes: `startLabel` (Task 1), `Gull`, `useParticipants` from `@livekit/components-react`.
- Produces: `Waiting({ tutorId, startsAt }: { tutorId: string; startsAt: string })`, rendered inside `LiveKitRoom`; `Room` gets two new props `tutorId: string` and `startsAt: string`.

- [ ] **Step 1: Implement `Waiting`.** Returns null once any participant has `identity === tutorId`, and stays null afterwards even if the tutor leaves (keep a "seen" flag in state set from an effect). Otherwise a card over the stage: `Gull pose="wait"`, "Your tutor hasn't arrived yet", `startLabel(startsAt, now)` updated each second, `role="status"`.
- [ ] **Step 2: In `room.tsx`** render `<Waiting …/>` inside `LiveKitRoom` only when `preview` is true (students; the tutor's `Room` gets `preview={false}`); in `room/page.tsx` pass `tutorId={meeting.tutor_id}` and `startsAt={meeting.starts_at}`.
- [ ] **Step 3: Check** `npx tsc --noEmit`. Expected: no errors. By hand in Task 5.
- [ ] **Step 4: Commit**: "Tell an early student their tutor has not arrived yet".

### Task 4: In-app dialog and the tutor strip

**Files:**
- Create: `src/components/ui/alert-dialog.tsx`, `src/app/meetings/[id]/room/presence.tsx`, `src/app/meetings/[id]/room/strip.tsx`
- Modify: `src/app/meetings/[id]/room/panel-view.tsx` (two `confirm()` calls, add the strip), `src/app/meetings/[id]/room/panel.tsx` (wrap in the provider), `src/app/meetings/[id]/room/room.tsx` (fill the context)

**Interfaces:**
- Consumes: `countHere`, `startLabel`, `turnoutNote` (Task 1); `RoomState` students list (`id`, `name`).
- Produces:
  - `ConfirmDialog({ open, onOpenChange, title, confirmLabel, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; confirmLabel: string; onConfirm: () => void })`, built on `AlertDialog` from `radix-ui` like `sheet.tsx`; Escape, outside click and Cancel close it without acting.
  - `PresenceProvider({ children })`, `usePresence(): string[]` (ids in the room now) and `useSetPresence(): (ids: string[]) => void`, in `presence.tsx`.
  - `Strip({ studentIds, startsAt }: { studentIds: string[]; startsAt: string })`: shows `{n} of {m} here`, `startLabel`, and `turnoutNote` when not null; `role="status"`.

- [ ] **Step 1: Dialog.** Write `alert-dialog.tsx` with `ConfirmDialog`; in `panel-view.tsx` hold `const [asking, setAsking] = useState<{ title: string; label: string; action: HostAction } | null>(null)`, make `one(..., ask)` and End meeting open it instead of calling `confirm()`, and render one `ConfirmDialog` that runs `act(asking.action)` and closes. Confirm labels: `End meeting` and `Remove`.
- [ ] **Step 2: Presence.** In `room.tsx` add a small child inside `LiveKitRoom` (next to `Arrivals`, tutor only) that calls `useSetPresence()` with the identities from `useParticipants()` (de-duplicated) in an effect; `TutorRoom` in `panel.tsx` wraps `TutorView` in `PresenceProvider`.
- [ ] **Step 3: Strip.** Implement `Strip` and render it in `TutorView`'s top bar after the title, with `studentIds={state.students.map((s) => s.id)}` and the class's `startsAt` (pass `startsAt` through `TutorRoom` props from `room/page.tsx`).
- [ ] **Step 4: Check** `npx tsc --noEmit`, `npm run lint`, `npx vitest run tests/room-clock.test.ts`. Expected: clean, PASS.
- [ ] **Step 5: Commit**: "Replace browser pop-ups with dialogs and show the tutor who is here".

### Task 5: Check by hand, record, hand over

**Files:**
- Modify: `docs/decisions.md`

- [ ] **Step 1: Run the full check.** `npm test` (it erases the local database; re-seed per the memory notes only if the shop is needed), `npx tsc --noEmit`, `npm run lint`. Expected: all pass.
- [ ] **Step 2: By hand** with `npm run dev`, a tutor and a student in two browsers, on a class starting in 20 minutes then in 8:
  - Class page shows `Room opens at …` and the button turns into "Enter the room" at the opening minute without reload.
  - Student enters first: waiting card shows; it disappears when the tutor joins; if the tutor then leaves, the card does not return.
  - End meeting and Remove open the dialog; Escape and Cancel do nothing; the confirm button acts once.
  - Strip counts students as they join and leave, and shows the note only from minute 15 with under 70% present.
- [ ] **Step 3: Record** decisions 181 onward in `docs/decisions.md` (what was built, who chose it, why, the risk), including: card shown only until the tutor is first seen; strip is information only.
- [ ] **Step 4: Commit** "Record the room and class page decisions", then stop. Pushing, the pull request, and anything online wait for the owner's go; update the next-steps memory after it is live.
