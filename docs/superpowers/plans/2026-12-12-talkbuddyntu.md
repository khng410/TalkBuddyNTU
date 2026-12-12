# TalkBuddyNTU Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A website where NTU tutors host online speaking rooms, students join, and both earn points to spend in their own shop.

**Architecture:** One Next.js app. All reads and writes go through server code; row level security is on for every table with no client policies, so the browser cannot touch data directly. LiveKit provides video and sends signed webhooks that record attendance; point rules are a pure function, and seat limits, awards and purchases are Postgres functions so they stay correct under concurrency.

**Tech Stack:** Next.js (App Router, TypeScript), Supabase (Postgres, email-code sign-in, pg_cron), LiveKit Cloud (`livekit-server-sdk`, `@livekit/components-react`, `livekit-client`), Vitest, npm, Node 22, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-12-talkbuddyntu-design.md`

## Global Constraints

- Sign-up only with an address ending in `@ntu.edu.vn`, confirmed by an emailed code. Real names are shown.
- A meeting is 30 to 60 minutes; 1 tutor and 3 to 7 students; the room closes at 60 minutes.
- A meeting counts if the tutor is present at least 30 minutes and at least 3 students are present for at least 75% of that time.
- 10 points per student, 20 per tutor; at most 2 earning meetings per person per role per day (`Asia/Ho_Chi_Minh`). All three numbers live in the `settings` table.
- The ledger is append-only. A balance is the sum of a person's entries for one role. Corrections are new entries.
- Ratings are visible only to the tutor and admins and never change points.
- No recording (never enable LiveKit egress). No payments, no mobile app.
- Interface in English.

## Review Focus

1. A removed student reconnects with the video token they already hold: they must be disconnected again and earn nothing.
2. LiveKit delivers a webhook twice or out of order: attendance and points must be the same as for one ordered delivery.
3. One person opens the room on a phone and a laptop: their time is counted once.
4. Two people take the last seat, or one person buys two items with points for one, at the same moment: only one succeeds.
5. A look-alike address (`a@ntu.edu.vn.evil.com`, `a@sv.ntu.edu.vn`) is rejected; `A@NTU.EDU.VN` is accepted.

## File Structure

```
supabase/migrations/        one SQL file per task that changes the database
src/lib/db.ts               service-role Supabase client (server only)
src/lib/auth.ts             current user and role guards
src/lib/livekit.ts          tokens and host actions
src/lib/settle.ts           pure rule: does a meeting count, who qualifies
src/lib/meetings.ts         create, sign up, cancel, end
src/lib/attendance.ts       webhook events to attendance rows
src/lib/shop.ts             balances and purchases
src/lib/safety.ts           ratings, reports, blocks
src/app/                    pages and API routes, one folder per screen
tests/                      one Vitest file per lib module
tests/helpers.ts            test users, meetings, database reset
```

Database tests run against local Supabase, so Docker Desktop must be running. LiveKit calls are mocked in tests.

---

### Task 1: Project and NTU sign-in

**Files:** Create the Next.js app at the repo root (keep `README.md` and `docs/`), `supabase/migrations/0001_profiles.sql`, `src/lib/db.ts`, `src/lib/auth.ts`, `src/app/login/page.tsx`, `tests/helpers.ts`, `tests/auth.test.ts`, `.env.example`

**Interfaces — Produces:**
- `db(): SupabaseClient` (service role, server only)
- `requireUser(): Promise<Profile>`, `requireTutor()`, `requireAdmin()`; each throws on a suspended or unauthorised user
- `type Profile = { id: string; email: string; fullName: string; tutorStatus: 'none'|'pending'|'approved'; isAdmin: boolean; suspended: boolean }`
- `createUser(opts?: Partial<Profile>): Promise<Profile>`, `resetDb(): Promise<void>` in `tests/helpers.ts`

- [ ] **Step 1: Scaffold.** `create-next-app` (TypeScript, App Router, `src/`), add `vitest` and `@supabase/supabase-js`, `@supabase/ssr`, `npx supabase init && npx supabase start`. Add `"test": "vitest run --no-file-parallelism"`.
- [ ] **Step 2: Failing test** `tests/auth.test.ts`:

```ts
test.each(['a@gmail.com', 'a@ntu.edu.vn.evil.com', 'a@sv.ntu.edu.vn', 'a@b@ntu.edu.vn'])(
  'rejects %s', async (email) => { expect((await signUp(email)).error).toBeTruthy(); });
test.each(['a@ntu.edu.vn', 'B@NTU.EDU.VN'])(
  'accepts %s', async (email) => { expect((await signUp(email)).error).toBeNull(); });
```
`signUp` calls `auth.signInWithOtp` with the **anon** key, so the rule is proven to hold without our pages.

- [ ] **Step 3: Run** `npm test` — the rejection cases FAIL.
- [ ] **Step 4: Migration.** `profiles` table (columns as `Profile`, `id` references `auth.users`), RLS on. Trigger before insert on `auth.users` raises unless `lower(email) ~ '^[^@]+@ntu\.edu\.vn$'`. Trigger after insert creates the profile.
- [ ] **Step 5: Pages.** `/login`: email, then 6-digit code; on first sign-in require full name. The Supabase email template must send `{{ .Token }}`.
- [ ] **Step 6: Run** `npm test` — PASS. **Commit** `Add NTU email sign-in`.

### Task 2: Tutor approval and admin

**Files:** Create `src/app/tutor/apply/page.tsx`, `src/app/admin/users/page.tsx`, `src/lib/users.ts`, `tests/users.test.ts`

**Interfaces — Consumes:** `requireUser`, `requireAdmin`, `createUser`. **Produces:** `applyAsTutor(userId)`, `setTutorStatus(adminId, userId, status)`, `setSuspended(adminId, userId, value)`

- [ ] **Step 1: Failing tests:** `'application becomes pending'`, `'admin approves'` (status `approved`), `'non-admin cannot approve'` (rejects), `'suspended user fails requireUser'`.
- [ ] **Step 2: Run** `npm test` — FAIL.
- [ ] **Step 3: Implement** the three functions and two pages. The first admin is set by hand in SQL; document the statement in `README.md`.
- [ ] **Step 4: Run** — PASS. **Commit** `Add tutor approval`.

### Task 3: Meetings and seats

**Files:** Create `supabase/migrations/0002_meetings.sql`, `src/lib/meetings.ts`, `src/app/meetings/page.tsx`, `src/app/meetings/new/page.tsx`, `src/app/meetings/[id]/page.tsx`, `tests/meetings.test.ts`

**Interfaces — Produces:**
- Tables `meetings(id, tutor_id, topic, language, level, starts_at, length_min, seats, status 'scheduled'|'live'|'ended'|'cancelled', locked, screen_share, counted, created_at)`, `signups(meeting_id, user_id, status 'joined'|'removed', primary key(meeting_id,user_id))`, `blocks(tutor_id, student_id)`
- `createMeeting(tutorId, input): Promise<string>`, `updateMeeting(tutorId, id, input)`, `cancelMeeting(tutorId, id)`, `signUp(userId, meetingId)`, `removeStudent(tutorId, meetingId, studentId)`

- [ ] **Step 1: Failing tests:**
  - `'length 29 and 61 rejected, 30 and 60 accepted'`
  - `'seats 2 and 8 rejected, 3 and 7 accepted'`
  - `'only an approved tutor creates'`
  - `'only the owner edits, cancels or removes'`
  - `'last seat goes to one of two simultaneous sign-ups'` (`Promise.allSettled`, one fulfilled)
  - `'removed, blocked, or own-meeting sign-up rejected'`
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** Check constraints for length and seats. SQL function `sign_up(p_user, p_meeting)` locks the meeting row (`for update`) before counting `joined` signups. Store times as `timestamptz`, show them in `Asia/Ho_Chi_Minh`.
- [ ] **Step 4: Run** — PASS. **Commit** `Add meetings and sign-up`.

### Task 4: Video room and tutor controls

**Files:** Create `src/lib/livekit.ts`, `src/app/meetings/[id]/room/page.tsx`, `src/app/api/meetings/[id]/token/route.ts`, `src/app/api/meetings/[id]/host/route.ts`, `tests/livekit.test.ts`

**Interfaces — Consumes:** `requireUser`, `meetings`, `signups`, `removeStudent`. **Produces:**
- `joinToken(user: Profile, meetingId: string): Promise<string>` — room name and meeting id are the same; identity is the user id, name is `fullName`
- `hostAction(tutorId, meetingId, action: {type:'mute'|'remove', userId} | {type:'lock'|'screenShare', on:boolean} | {type:'end'})`

- [ ] **Step 1: Failing tests:**
  - `'signed-up student and the tutor get a token'`
  - `'no sign-up, removed, suspended, ended or cancelled: refused'`
  - `'locked room refuses a new joiner and readmits someone who already attended'` (the test inserts the `attendance` row itself)
  - `'token before start minus 10 minutes is refused'`
  - `'non-owner host action rejected'`
  - `'remove marks signup removed and calls removeParticipant'`
  - `'screen share is off for students unless enabled'` (check the token's `canPublishSources`)
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** with `AccessToken` and `RoomServiceClient`; `maxParticipants: 8`. Room page uses `LiveKitRoom` + `VideoConference` with a tutor control panel. Migration `0003_attendance.sql`: `attendance(participant_sid primary key, meeting_id, user_id, joined_at, left_at)`.
- [ ] **Step 4: Run** — PASS. **Manual check:** create a free LiveKit Cloud project, fill `.env.local`, join from two browsers, try each control. **Commit** `Add video room and tutor controls`.

### Task 5: Attendance from webhooks

**Files:** Create `src/lib/attendance.ts`, `src/app/api/livekit/webhook/route.ts`, `tests/attendance.test.ts`

**Interfaces — Produces:** `handleEvent(event: WebhookEvent): Promise<void>`

- [ ] **Step 1: Failing tests:**
  - `'join then leave writes one row with both times'`
  - `'same event twice changes nothing'`
  - `'leave before join gives the same row'`
  - `'join by a removed or blocked user calls removeParticipant and writes no row'`
  - `'first tutor join sets status live'`
  - `'bad signature returns 401'`
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** Verify with `WebhookReceiver` on the raw body and `Authorization` header. Upsert on participant sid, using LiveKit's timestamps, never the server clock. Ignore rooms that match no meeting.
- [ ] **Step 4: Run** — PASS. **Commit** `Record attendance from LiveKit`.

### Task 6: Points

**Files:** Create `src/lib/settle.ts`, `supabase/migrations/0004_points.sql`, `src/app/api/cron/close-meetings/route.ts`, `tests/settle.test.ts`, `tests/award.test.ts`; modify `src/lib/meetings.ts`, `src/lib/attendance.ts`

**Interfaces — Produces:**
- `type Interval = { joinedAt: number; leftAt: number | null }` (epoch ms)
- `settle(input: { startsAt: number; endedAt: number; tutor: Interval[]; students: Record<string, Interval[]> }): { counts: boolean; tutorMinutes: number; qualified: string[] }`
- `endMeeting(meetingId: string, endedAt: number): Promise<void>` — safe to call any number of times
- Tables `ledger(id, user_id, role 'student'|'tutor', amount int, kind 'earn'|'spend'|'correction', meeting_id, item_id, created_at)` with a unique index on `(meeting_id,user_id,role) where kind='earn'`; `settings(student_points 10, tutor_points 20, daily_cap 2)` single row

Rule: merge each person's overlapping intervals; a `null` `leftAt` ends at `endedAt`. Tutor time is clipped to 60 minutes from the tutor's first join. A student's time is only what overlaps tutor time.

- [ ] **Step 1: Failing tests** in `settle.test.ts`:
  - `'tutor 30:00 with 3 students counts'`; `'tutor 29:59 does not'`
  - `'only 2 students at 75% does not count'`
  - `'exactly 75% qualifies, one second less does not'`
  - `'two devices overlapping are counted once'`
  - `'time without the tutor is ignored'`
  - `'time past 60 minutes is ignored'`
  - `'missing leave ends at endedAt'`

  and in `award.test.ts`: `'awards 10 and 20'`, `'ending twice awards once'`, `'third meeting of the day earns nothing'`, `'uncounted meeting writes no entries'`, `'ledger rows cannot be updated or deleted'`, `'cron route without the secret returns 401'`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** `settle`, then SQL function `award(p_meeting, p_students uuid[])` (advisory lock per user before counting that day's entries, day taken from `starts_at`), a trigger blocking update/delete on `ledger`, and `endMeeting`. Call `endMeeting` from the host `end` action, the `room_finished` webhook, and the cron route.
- [ ] **Step 4: Cron route** checks a `CRON_SECRET` bearer header, ends every meeting whose tutor first joined 60 or more minutes ago (and deletes its LiveKit room). Schedule it every minute with `pg_cron` + `pg_net` in Task 9.
- [ ] **Step 5: Run** — PASS. **Commit** `Award points for counted meetings`.

### Task 7: Shops

**Files:** Create `supabase/migrations/0005_shop.sql`, `src/lib/shop.ts`, `src/app/shop/page.tsx`, `src/app/admin/items/page.tsx`, `src/app/admin/settings/page.tsx`, `tests/shop.test.ts`; modify `sign_up` and the profile header

**Interfaces — Produces:**
- `items(id, shop 'student'|'tutor', type 'avatar'|'frame'|'badge'|'priority_booking'|'study_benefit'|'real_good', name, price, active)`, `inventory(user_id, item_id, equipped, primary key(user_id,item_id))`
- `balance(userId, role): Promise<number>`, `buy(userId, itemId): Promise<void>`, `equip(userId, itemId): Promise<void>`

- [ ] **Step 1: Failing tests:** `'buy deducts and adds to inventory'`, `'insufficient balance rejected'`, `'two simultaneous buys with points for one: one succeeds'`, `'student points cannot buy in tutor shop'`, `'owned or inactive item rejected'`, `'non-tutor cannot use tutor shop'`, `'without priority booking, sign-up in the first 24 hours of a meeting is refused; with it, accepted'`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** SQL function `buy_item` under the same per-user advisory lock as `award`. Only `avatar`, `frame`, `badge`, `priority_booking` can be created in this version. Priority booking is permanent once bought; the 24-hour head start applies only while at least one active priority item exists.
- [ ] **Step 4: Run** — PASS. **Commit** `Add student and tutor shops`.

### Task 8: Ratings, reports, blocks

**Files:** Create `supabase/migrations/0006_safety.sql`, `src/lib/safety.ts`, `src/app/admin/reports/page.tsx`, `tests/safety.test.ts`; modify `src/app/meetings/[id]/page.tsx`

**Interfaces — Produces:** `rate(studentId, meetingId, stars: 1|2|3|4|5, comment?)`, `ratingsFor(viewerId, meetingId)`, `report(tutorId, meetingId, studentId, reason)`, `block(tutorId, studentId)`, `unblock(tutorId, studentId)`, `resolveReport(adminId, reportId)`

- [ ] **Step 1: Failing tests:** `'only an attendee rates, once, after the meeting ended'`, `'ratings visible to that tutor and admins only'`, `'rating changes no ledger entry'`, `'only the meeting tutor reports, with a non-empty reason'`, `'block removes future sign-ups with that tutor'`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**, adding the after-meeting view: attendance with minutes for the tutor, rating form for students.
- [ ] **Step 4: Run** — PASS. **Commit** `Add ratings, reports and blocking`.

### Task 9: Deploy and check end to end

**Files:** Create `supabase/migrations/0007_cron.sql`; modify `README.md`, `.env.example`

- [ ] **Step 1:** Write setup and deploy steps in `README.md`: hosted Supabase project, custom SMTP (the built-in mailer is heavily rate limited), LiveKit project and webhook URL, Vercel environment variables, first-admin statement. The owner creates the accounts.
- [ ] **Step 2:** Schedule the close-meetings call every minute; URL and secret come from Supabase Vault, not the migration.
- [ ] **Step 3:** `npm test && npm run build` — PASS.
- [ ] **Step 4:** Deploy (ask the owner first). Run one real meeting with 1 tutor and 3 students for 31 minutes: points 20 and 10 appear, one purchase works, a removed student cannot stay.
- [ ] **Step 5: Commit** `Add deployment setup`.
