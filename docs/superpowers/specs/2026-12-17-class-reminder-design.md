# Class reminder email (Part A of the meeting UX work)

Status: approved by the owner in conversation, 2026-12-17. Part B (room and class-page changes) gets its own design.

## Intent
Tutors and students forget classes, and a tutor who does not arrive gets the class cancelled and a flag (`cancelLate`). An email about 10 minutes before the start, with a link to the room, makes the first real classes smoother.

## Goals
- The tutor and every student with a confirmed seat get one email about 10 minutes before the start.
- A student can switch it off; the tutor cannot.
- Nobody is mailed twice for one class.

## Non-goals
- No opt-out for the other emails (cancellation, integrity warning, appeal result, tutor application and approval): people need those.
- No one-click unsubscribe link (needs a signed token); the email points to the Profile page instead.
- No SMS, push, calendar file, or second reminder (for example 24 hours before).
- No new scheduler or mail service.

## Anti-goals
- A reminder for a cancelled class, a held (unconfirmed) seat, a removed student, or a class the person just booked.
- Any change to how the other emails are sent.

## Constraints
- Mail goes through the existing queue: rows in `emails`, sent by `sendPendingMail` (Resend; linked second address gets a copy). Resend's free plan allows 100 mails a day; a class of 6 plus the tutor is 7 mails, up to 14 with linked addresses. Fine for about 10 classes a month; note it, do not build for it.
- The job runs every minute (`/api/cron/close-meetings`, pg_cron), so "10 minutes" means 9 to 10 minutes before.
- Database changes follow the existing pattern: a numbered migration, tested locally, applied to the live project with the Supabase CLI (`--remote`), with `service_role` grants written in the migration (decision 175).
- Log the decisions in `docs/decisions.md`.

## Approaches
1. **A step in the existing one-minute job, queuing into `emails` (chosen).** No new moving parts; sending, retry and the `email.failed` log already exist.
2. A separate Vercel scheduled job: a second scheduler for no gain.
3. Send from a page or action: nobody is on the site 10 minutes before a class, so nothing triggers it.

Not repeating a reminder: `reminded_at` on `meetings` (chosen). The `emails` table has no class id or category to dedupe on, so a unique key there would change it more.

## Design
- Migration (next number after 0028): `meetings.reminded_at timestamptz`; `profiles.remind_by_email boolean not null default true`; a SQL function that, for scheduled meetings with `reminded_at is null` and `starts_at` between now and now + 10 minutes, sets `reminded_at = now()` and inserts one `emails` row for the tutor and one for each `joined` signup whose `remind_by_email` is true. Doing it in one function (like `header_state`, `shop_state`) makes marking and queuing one atomic step, so a crash cannot mail twice or never. Include grants for `service_role`.
- Late booking: if a student joins after the reminder was queued, or a class is created inside the last 10 minutes, no reminder for that student (accepted; the class page is already in front of them).
- Changed start time: saving a new `starts_at` on a scheduled class sets `reminded_at` back to null, so the reminder goes out 10 minutes before the new time (the save step, `save` in `meetings/[id]/actions.ts`).
- Job: a new `job('reminders', ...)` in `close-meetings/route.ts`, before the `email` job so the mails go out in the same minute.
- Email: subject "Your class starts soon: <topic>". Body: topic, start time in Vietnam time (`Asia/Ho_Chi_Minh`, UTC+7, written in SQL like the cancellation email in migration 0012: `DD Mon YYYY HH24:MI`), link `{site}/meetings/<id>/room`. Students' copy ends "Turn these off on your profile page: {site}/profile". The tutor's copy has no such line. `{site}` is already filled in by `sendPendingMail`.
- Profile page: a checkbox for students, "Email me 10 minutes before my classes", saved with the profile form. Tutors do not see it: the page already passes `tutor={user.tutorStatus === 'approved'}` to the profile view, so the checkbox shows when that is false. An approved tutor who also books a seat in another tutor's class is always reminded for it (accepted).
- Tests: who is mailed (tutor; joined) and who is not (held, removed, cancelled class, opted out); a second run queues nothing; a class outside the 10-minute window is skipped.

## Left to the builder
- The migration number, where exactly the reset of `reminded_at` goes, exact wording of the email, how the Profile form saves the checkbox, and the shape of the test (use the existing pattern for database functions).
- Calls made by Claude, not the owner, to check: Vietnam time in the email (confirmed by the owner, who corrected Singapore); no reminder for late bookings; the start-time reset; the tutor copy has no opt-out line; the mark-and-queue step is one SQL function.
