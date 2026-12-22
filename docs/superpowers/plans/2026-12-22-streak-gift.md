# 30-day login gift Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Opening the site 30 days in a row gives a special item, then the count starts again.

**Architecture:** One database function counts the day and gives the gift. A small client component calls it through a server action. A gift item is a hidden item with `items.gift` set.

**Tech Stack:** Next.js 16.5 App Router, React 19, Supabase (Postgres), Vitest, Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-12-22-streak-gift-design.md`

## Global Constraints
- Days are Vietnam time (`Asia/Ho_Chi_Minh`). No new dependencies. Short, plain English copy. Keep the site's style (impeccable for UI).
- The migration is additive; new functions are granted to `service_role` only. Nothing is run on the live database.

## Review Focus
- Two tabs check in at once: one day, at most one gift.
- A bulk "Show" that includes a gift item: refused, nothing changes.
- A tutor whose tutor shop is closed by flags: gets only a student gift.
- A lost connection during check-in: the next page change tries again.
- A gift waiting at 30+, then weeks away: still arrives.

## Tasks

### Task 1: Database and library
**Files:** create `supabase/migrations/0036_streak_gift.sql`, `src/lib/streak.ts`, `tests/streak.test.ts`; modify `src/lib/shop.ts`, `src/lib/auth.ts`, `tests/helpers.ts`.

**Produces:** `checkIn(userId): Promise<{ counted: boolean; gift: Item | null }>`, `Item.gift: boolean`, `ItemPatch.gift?: boolean`, `Profile.streak: number`.

- [ ] Write `tests/streak.test.ts` (the cases in the spec's Verification plus Review Focus lines 1, 2, 3, 5); run `npx vitest run tests/streak.test.ts`, expect failure.
- [ ] Write the migration (`profiles.streak`, `profiles.streak_day`, `items.gift`, check `not (gift and active)`, `check_in`, `edit_items`), apply it to the local database, write the library code.
- [ ] Run the test again, expect pass. Commit.

### Task 2: What people see
**Files:** create `src/app/check-in.ts` (server action `checkInAction(): Promise<{ counted: boolean; gift: { name: string } | null } | null>`), `src/components/check-in.tsx`; modify `src/lib/time.ts` (`dayVN(date): string`, `YYYY-MM-DD`), `src/app/layout.tsx`, `src/app/profile/view.tsx`, `src/app/profile/page.tsx`, `src/components/admin-items.tsx`, `src/lib/items-view.ts`, `src/app/privacy/page.tsx`, `docs/decisions.md`.

- [ ] Load `impeccable`, then build the profile card, the gift message and the Items page tick and tag.
- [ ] `npm test`, `npm run lint`, `npm run build`, re-seed the local database.
- [ ] Check in the browser (streak 29, yesterday), phone width and dark mode. Commit.
