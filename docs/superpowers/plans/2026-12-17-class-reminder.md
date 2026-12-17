# Class reminder email Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Email the tutor and every confirmed student about 10 minutes before a class starts; anyone can switch it off (changed from students only on 2026-12-17, by the owner).

**Architecture:** One SQL function (`queue_reminders`) marks due classes and inserts the `emails` rows in a single statement. A new `job('reminders', ...)` in the existing one-minute cron route calls it just before the existing `email` job sends the queue. A new `profiles.remind_by_email` column plus a Profile-page checkbox holds the student's choice.

**Tech Stack:** Next.js (read `node_modules/next/dist/docs/` before touching pages/actions, per AGENTS.md), Supabase Postgres migrations, vitest against the local Supabase (`npx supabase start`), Resend through the existing `sendPendingMail`.

**Spec:** `docs/superpowers/specs/2026-12-17-class-reminder-design.md`

## Global Constraints

- Reminder goes out about 10 minutes before `starts_at`; the job runs every minute, so 9 to 10 minutes.
- Recipients: the tutor, and every signup with `status = 'joined'` and `profiles.remind_by_email`. Never `held`, `removed`, or a cancelled/ended class.
- Time in the email is Vietnam time, written in SQL as `to_char(starts_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI')` (same as migration 0012).
- Link is `{site}/meetings/<id>/room`; `{site}` is filled in by `sendPendingMail`. Every copy ends with a line linking `{site}/profile`.
- Other emails (cancellation, warning, appeal, tutor notices) stay unchangeable by the person.
- New migration is `supabase/migrations/0029_class_reminder.sql`; it revokes execute from `public, anon, authenticated` and grants it to `service_role` (decision 175).
- Every decision and its reason goes in `docs/decisions.md` (owner's rule).
- Branch: `class-reminder`.

## Review Focus

- A class created less than 10 minutes before its start gets no reminder (test in Task 1).
- A tutor who fixes a typo inside the last 10 minutes must not cause a second reminder; only a changed `starts_at` re-arms it (Task 1).
- A student who books after the reminder went out gets nothing and does not cause a resend (Task 1).
- A tutor with no students still gets the reminder (Task 1).
- A class that is cancelled before the window gets nothing (Task 1).

---

### Task 1: The database function, the trigger and the columns

**Files:**
- Create: `supabase/migrations/0029_class_reminder.sql`
- Create: `src/lib/reminders.ts`
- Test: `tests/reminders.test.ts`

**Interfaces:**
- Produces: `queueReminders(): Promise<number>` in `src/lib/reminders.ts` (calls `rpc<number>('queue_reminders')`, returns how many mails were queued); `profiles.remind_by_email boolean not null default true`; `meetings.reminded_at timestamptz`.

- [ ] **Step 1: Write the failing tests** in `tests/reminders.test.ts`, using `resetDb`, `createUser`, `createMeeting`, `meetingInput`, `bookAndConfirm`, `sql` from existing helpers. A local helper `due(meetingId, minutes)` runs `update meetings set starts_at = now() + $2 * interval '1 minute', created_at = now() - interval '1 day' where id = $1`. Tests (each reads rows with `db().from('emails')` filtered by the person's id):
  - `a class starting in 8 minutes queues one mail for the tutor and one for each joined student, and none for a held, removed or opted-out student`
  - `the mail names the topic, the Vietnam time, and the room link; only the student copy has the profile line` — assert `body` contains `/meetings/${id}/room` and the start time as `DD Mon YYYY HH24:MI` in Vietnam time (compute the expected text from `formatVN`'s zone, not from the machine's); student body contains `{site}/profile`, tutor body does not.
  - `a second run queues nothing` — `expect(await queueReminders()).toBe(0)`.
  - `a class starting in 15 minutes is skipped; a class that already started is skipped`
  - `a class created 5 minutes before its start gets no reminder` (set `created_at = now()` in that test)
  - `a tutor with no students still gets the reminder`
  - `a cancelled class gets nothing` (`update meetings set status = 'cancelled'`)
  - `a student who books after the reminder went out gets nothing and nothing is resent`
  - `changing starts_at re-arms the reminder, saving a new topic does not` — after the first run, `update topic` then `queueReminders()` returns 0; `update starts_at` to 8 minutes from now then it returns the new count.

- [ ] **Step 2: Run to verify they fail**

Run: `npx vitest run tests/reminders.test.ts`
Expected: FAIL (module `@/lib/reminders` not found).

- [ ] **Step 3: Write `0029_class_reminder.sql`.** It adds the two columns; a `before update of starts_at on public.meetings` trigger that sets `new.reminded_at = null` when `old.starts_at is distinct from new.starts_at`; and `public.queue_reminders() returns int language sql` that, in one statement, does `update meetings set reminded_at = now()` for rows with `reminded_at is null`, `status in ('scheduled','live')`, `starts_at > now()`, `starts_at <= now() + interval '10 minutes'` and `created_at <= starts_at - interval '10 minutes'` (the status, with `live`, is Claude's call: a tutor who entered early must not stop students being reminded), `returning` the id, topic, starts_at, tutor_id; then inserts into `public.emails (to_user, subject, body)` the tutor row and the student rows (`joined` and `remind_by_email`), subject `Your class starts soon: <topic>`, and returns the number of inserted rows. Student body ends with the profile line. Add revoke and grant as in `0028_header_state.sql`.

- [ ] **Step 4: Implement `queueReminders` in `src/lib/reminders.ts`** as `export const queueReminders = () => rpc<number>('queue_reminders');` (import `rpc` from `./db`, add `'server-only'` like `mail.ts`).

- [ ] **Step 5: Reset the local database and run the tests**

Run: `npx supabase db reset && npx vitest run tests/reminders.test.ts`
Expected: all PASS.

- [ ] **Step 6: Log decisions** as the next row(s) in `docs/decisions.md` (approach 1 chosen, `reminded_at` per class, trigger on `starts_at`, Vietnam time, no reminder for late bookings, `live` counted), then commit.

```bash
git add supabase/migrations/0029_class_reminder.sql src/lib/reminders.ts tests/reminders.test.ts docs/decisions.md
git commit -m "Queue a reminder email 10 minutes before a class"
```

### Task 2: Send it every minute

**Files:**
- Modify: `src/app/api/cron/close-meetings/route.ts`

**Interfaces:**
- Consumes: `queueReminders(): Promise<number>` from Task 1.

- [ ] **Step 1: Add `await job('reminders', queueReminders);`** immediately before `await job('email', sendPendingMail);`, and update the doc comment above `POST` ("... queues reminders, sends email"). Import from `@/lib/reminders`. A failure is logged as `job.failed` by the existing `job` wrapper; no extra handling.

- [ ] **Step 2: Run the whole suite and the type check**

Run: `npx vitest run && npx tsc --noEmit`
Expected: all PASS, no type errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/cron/close-meetings/route.ts
git commit -m "Run the reminder step every minute, before the mail is sent"
```

### Task 3: The student's checkbox

**Files:**
- Modify: `src/lib/reminders.ts` (add `setRemindByEmail`), `src/lib/auth.ts` (add `remindByEmail` to `Profile`), `src/app/profile/page.tsx` (a server action and the card), 
- Create: `src/app/profile/reminder-card.tsx`
- Test: `tests/reminders.test.ts` (extend)

**Interfaces:**
- Produces: `setRemindByEmail(userId: string, on: boolean): Promise<void>` (updates `profiles.remind_by_email`, throws on error); `Profile.remindByEmail: boolean` from `loadProfile`; `ReminderCard({ on, save }: { on: boolean; save: (form: FormData) => void | Promise<void> })`.

- [ ] **Step 1: Write the failing test** `setRemindByEmail switches the choice off and on, and the reminder follows it` in `tests/reminders.test.ts`: turn it off, run `queueReminders` for a due class, assert that student has no mail; the repeat with it on (new class) has one.

- [ ] **Step 2: Run to verify it fails**

Run: `npx vitest run tests/reminders.test.ts -t setRemindByEmail`
Expected: FAIL (`setRemindByEmail` not exported).

- [ ] **Step 3: Implement** `setRemindByEmail`; add `remindByEmail: data.remind_by_email` to `loadProfile` (and anywhere else a `Profile` object is built, found by `tsc`); add `ReminderCard` in the style of `link-card.tsx` (a `<form action={save}>` with a checkbox `name="remind"` labelled "Email me 10 minutes before my classes" and a `SubmitButton`); in `profile/page.tsx` add a `'use server'` action `remind(form: FormData)` that calls `run((id) => setRemindByEmail(id, form.get('remind') === 'on'))`, and pass `keep={<><LinkCard .../>{user.tutorStatus !== 'approved' && <ReminderCard on={user.remindByEmail} save={remind} />}</>}`.

- [ ] **Step 4: Run tests, type check and look at it**

Run: `npx vitest run && npx tsc --noEmit`, then `npm run dev` and open `/profile` as a student (checkbox shows and saves; reload keeps it) and as an approved tutor (no checkbox).
Expected: PASS; the page behaves as described.

- [ ] **Step 5: Commit**

```bash
git add src/lib/reminders.ts src/lib/auth.ts src/app/profile tests/reminders.test.ts
git commit -m "Let students switch the class reminder off on the Profile page"
```

### Task 4: Put it online (only when the owner says go)

**Files:**
- Modify: `docs/decisions.md`

- [ ] **Step 1: Ask the owner for a go**; do nothing online before it. No class should be live or scheduled within the hour.

- [ ] **Step 2: Back up, dry-run, push the database**

Run: the README's backup commands (`supabase db dump --linked`), then `npx supabase db push --remote --dry-run`.
Expected: only `0029` pending. Then `npx supabase db push --remote`.

- [ ] **Step 3: Push the branch and merge by pull request**, as with earlier changes (#9, #10).

- [ ] **Step 4: Check online** that `queue_reminders` runs for `service_role` (decision 175): call `select public.queue_reminders();` against the live project with the CLI and expect `0`.

- [ ] **Step 5: Record** what was done and the result in `docs/decisions.md`, and update the memory note on next steps.
