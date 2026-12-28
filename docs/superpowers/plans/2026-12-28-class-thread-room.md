# Class thread, release 1 (in the room) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student can ask for help or pass on their turn, both sides can write notes in the room, and everyone sees the time left.

**Architecture:** New columns on `meetings` and `signups`, read by the room state that is already polled every 3 seconds. Notes save through server actions, by themselves, into the existing `tutor_notes` and `student_notes`.

**Tech Stack:** Next.js 16, React 19, Supabase, LiveKit, Vitest. No new package.

**Spec:** `docs/superpowers/specs/2026-12-28-class-thread-design.md`

## Global Constraints
- Short English; 44px touch targets; one kind of coral action per view; Reduce motion; light and dark.
- Only the tutor ever learns that a student passed or asked for help.
- Migration 0042 only adds columns: the code now live must keep working after it.
- Nothing goes live, and nothing is pushed, without the owner's yes.

## Review Focus
- A tap on Pass just after the tutor moved on: the next speaker keeps the turn (Task 1).
- A new card after a pass: the student who passed does not get the turn back (Task 1).
- The class ends while someone is typing: the last words are saved before the page changes (Task 3).
- A save fails (Wi-Fi drops): the text stays and the person is told (Task 3).
- An older save finishes after newer typing: "Saved" shows only when the newest text is saved (Task 3).

### Task 1: Help and pass on a turn
**Files:** create `supabase/migrations/0042_class_thread.sql`; modify `src/lib/room.ts`, `src/lib/meetings.ts` (type), `src/lib/notices.ts`; test `tests/room.test.ts`, `tests/notices.test.ts`.

**Interfaces, produces:**
- `signTurn(userId: string, meetingId: string, sign: 'help' | 'pass'): Promise<void>`
- host `RoomState` gains `sign: 'help' | 'pass' | null` and `turnAt: string | null`; student `RoomState` gains `helpAsked: boolean`

- [x] Write failing tests: only the current speaker can sign; a late tap is refused and changes nothing; after a pass students see `speaker: null, yourTurn: false` with no sign, the tutor sees `sign: 'pass'`; `newCard` after a pass gives no turn back; the next pick is someone else when two are present; `newCard` clears "help"; notices "An would like help." and "An passed this time.", each once
- [x] Run them, see them fail; add the migration and code; see them pass; commit

### Task 2: Time left
**Files:** modify `src/lib/room-clock.ts`, `room/strip.tsx`, `room/page.tsx`; create `room/time-left.tsx`; test `tests/room-clock.test.ts`.

**Interfaces, produces:** `timeLeft(startsAt: string, lengthMin: number, now: number): string | null` (null before the start), `turnLength(turnAt: string, now: number): string` as `m:ss`

- [x] Failing test: null before the start; "45 min left" at the start; "1 min left" in the last minute; "Time is up" from the end on; `turnLength` never negative
- [x] Implement, pass, commit

### Task 3: Notes in the room
**Files:** modify `src/lib/memo.ts`, `room/actions.ts`, `room/room.tsx`, `room/panel-view.tsx`, `room/panel.tsx`, `room/page.tsx`; create `room/notes.tsx`, `room/side.tsx`; test `tests/memo.test.ts`.

**Interfaces, produces:**
- `studentNote(userId: string, meetingId: string): Promise<string>`
- actions `keepTutorNotes(meetingId, notes)` and `keepMyNote(meetingId, text)`, each `Promise<{ error?: string }>`
- `flushNotes(): Promise<void>` from `room/notes.tsx`: saves what is unsaved, waits at most 2 seconds; `room.tsx` awaits it before leaving

- [x] Failing tests: a booked student writes before the end and finds the same text in the memo after; a held, removed or unrelated person, and anyone in a cancelled class, is refused
- [x] Implement, pass, commit

### Task 4: Buttons, layout, documents, whole check
**Files:** modify `room/card.tsx`, `room/hand.tsx`, `room/panel-view.tsx`, `src/app/globals.css`, `src/app/privacy/page.tsx`, `docs/decisions.md`.

- [x] "Help me" and "Pass this time" on the student's card; the sign and turn length in the tutor's card block
- [x] Privacy page and decisions
- [x] Tests, lint, build; browser check with tutor and student at 320, 390 and 1280px, light and dark; commit
