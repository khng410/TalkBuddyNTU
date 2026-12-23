# Weekly goal and daily challenge (7 ticks = a legendary item)

## Context
Next on the list after the 30-day gift (decision 248). The aim is to bring people back to practise speaking: a weekly goal that rewards classes, and a small daily challenge that works on days without a class.

**Goals:** 2 counted classes a week earns bonus points; 7 finished daily challenges earn a random legendary item.
**Not goals:** emails, leaderboards, AI checks, uploading recordings, admin editing of tasks or questions.
**Would be a failure:** a reward paid twice, a challenge nobody can finish that day, a second pop-up on top of the 30-day one.

## Chosen by the owner
- Daily challenge with mixed small tasks; one tick a day; any 7 days (no reset).
- 7 ticks give a random legendary item. The 30-day gift stays.
- Weekly goal counts counted classes; reward is bonus points.

## My proposals (check these)
**Weekly goal**
- 2 counted classes, Monday to Sunday (Vietnam time, by class start). Students by attending, tutors by teaching.
- Bonus equals one class in the current settings (10 student, 20 tutor), once per week per role.
- It arrives with the points for the second class (when the tutor confirms, or after 24 h).
- A class with an active warning does not count; a warning on the completing class also takes the bonus back.

**Daily challenge** (the task rotates by date, the same for everyone)
1. **Speak:** pick a level, answer that day's speaking card aloud for at least 30 s, play it back. Recorded in the browser only. This can be faked.
2. **Quiz:** 3 English multiple-choice questions, checked on the server, retry allowed. One bank of about 60 questions (A2 to B1).
3. **Book:** confirm a seat in a class today.
- The quiz is also accepted on speak and book days (no microphone, or no class to book).
- Random item: an active legendary item not already owned, from the student shop, plus the tutor shop for approved tutors; closed shops skipped. None left: the 7 ticks wait.
- Cost to know: a legendary costs 5000 points (about 500 classes); this gives one per 7 small tasks.

## Design brief (impeccable shape; Operate mode, existing world)
A student on a phone with two minutes. Same cards, dots, light and dark as the gift card. No new tab: everything sits on **Events**, in this order: Today's challenge, This week, 30-day gift, owner events.

    Today's challenge                 ticks ● ● ● ○ ○ ○ ○ (gift)
    Speak for 30 seconds
    "What did you do last weekend?"   [Level: B1 v]
    [ Start recording ]     Do the quiz instead

    This week                                        1 of 2
    One more class that counts earns 10 bonus points.

- States: not done, recording (timer, Stop), recorded (play, "Get my tick"), done today ("Come back tomorrow"), item received ("You got <name>!" with a link to Profile), mic refused (message plus quiz link), wrong quiz answer (mark it, keep the right ones).
- Targets at least 44px, keyboard usable, result announced (`role="status"`), no motion under reduced motion.
- The existing gift pop-up gets one line, "Today's challenge: 3 of 7 ticks". No new pop-up.

## Implementation
Branch `weekly-goal` from `main`. Read the server actions guide in `node_modules/next/dist/docs/` first. Load impeccable's `reference/craft-floor.md` before UI edits. Test first.

0. Save this design as `docs/superpowers/specs/2026-12-23-weekly-goal-challenge-design.md`; add the choices to `docs/decisions.md`.
1. `supabase/migrations/0038_weekly_goal_challenge.sql` (additive, safe for the live code):
   - `ledger.kind` check adds `'bonus'`; `ledger.week date`; unique index `(user_id, role, week) where kind = 'bonus'`.
   - `create or replace pay_meeting` (from `0014_confirm.sql`): after the earn insert, count this week's earn rows for the person and role; at 2 or more insert the bonus `on conflict do nothing`, before the warning check.
   - `create or replace reverse_earnings` (`0016_integrity.sql`): include `'bonus'`.
   - `profiles.ticks int default 0`, `profiles.tick_day date`.
   - `tick(p_user)`: same advisory lock and Vietnam date as `check_in` (`0036`); at most one a day; at 7 give the item, `log_event('gift.challenge')`, reset to 0. `service_role` only.
2. `src/lib/challenge.ts`: task of the day, quiz bank and checking (server only), booking check (`signups.confirmed_at` today), `tick`. Reuse `CARDS` (`lib/cards.ts`), `dayVN` (`lib/time.ts`), `rpc` (`lib/db.ts`).
3. `src/lib/points.ts`: `weekProgress(userId, role)`.
4. Server actions in `src/app/events/` following `src/app/check-in.ts` (`requireUser`, `assertSessionLive`). The server rejects a task that is not allowed today.
5. `src/components/challenge-card.tsx` (client, `MediaRecorder`), a small `WeekGoal` card, `src/app/events/page.tsx`, the line in `gift-popup.tsx` (value passed from `checkInAction`), `lib/auth.ts` profile fields.
6. `src/app/privacy/page.tsx`: ticks and their date are kept; recordings never leave the device.

Skipped: level remembered in the database, tutor-role card for people with both roles beyond a second line in "This week".

## Verification
- `tests/challenge.test.ts`: one tick a day; two tabs at once count once; 7th tick gives one unowned legendary; none left waits; tutor items only for tutors; wrong quiz answers give no tick; wrong task type refused.
- `tests/award.test.ts`: second counted class of a week pays the bonus once; a third pays none; different weeks separate; warning reverses it; bonus does not count towards the daily cap or the island.
- `npm test` (erases the local database; re-seed from `supabase/seed/`), `npm run build`.
- Browser, locally: each task type, the 7th tick, microphone refused, phone width, dark mode.
- Going live is a separate step needing your yes: backup, migration 0038 on the live database, then push and PR (you merge).
