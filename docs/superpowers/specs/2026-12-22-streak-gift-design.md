# 30-day login gift (2026-12-22)

## Context
Decision 248 in `docs/decisions.md`: the next feature is a gift for opening the site 30 days in a row, to bring people back to practise. The demo moved to about March 2027 (row 257).

**Goals:** count days in a row, give a special item on day 30, then start again.
**Not goals:** emails or reminders, leaderboards, streak repair or freeze, points as a reward.
**Would be a failure:** someone loses a streak they kept; a gift item can also be bought or won.

## Approaches to counting a day
- **A. The browser checks in (chosen by the owner).** Counts real visits, including a tab left open. Needs JavaScript.
- B. Count while drawing the header. Least code, but misses a tab left open, because the layout does not reload between pages.
- C. Count in the sign-in check on every request. A database call each time, and counts background loading.

## What people see
- Profile: a card "30-day gift: day 12 of 30. Open the site every day; missing a day starts again."
- On the day it arrives: a dismissible message "You got <name>!" with a link to the profile, where it can be worn.
- Owners, on the Items page: a "30-day gift" tick in an item's Edit row, and a tag on gift items.

## Rules
- A day is a Vietnam-time day on which a signed-in, active person opens or looks at the site (chosen by the owner's "Recommended" answers and stated in chat).
- Owners pick the gift items; after a gift the count starts again at 0 (both chosen by the owner).
- A gift item is a hidden item, so it cannot be bought, won or bought with lucky points, and its owners can still wear it.

My proposals, to check while reading:
- Students and tutors, one streak per person. The gift is random among gift items they do not own: student-shop gifts for everyone, tutor-shop gifts for approved tutors too; a shop closed by flags is left out.
- No gift available on day 30: it waits, a missed day no longer resets, and it arrives on the first visit after an owner adds one.
- To make a new gift: add the item as today, then tick it in Edit (ticking hides it).
- "Show" on a gift item is refused until it is unticked. Priority booking cannot be a gift.
- The privacy page gains one line: the date of the last visit is kept.

## Implementation
Branch from `main`. Read the server actions guide in `node_modules/next/dist/docs/` first (AGENTS.md).

- `supabase/migrations/0036_streak_gift.sql`, additive so the live code keeps working:
  - `profiles.streak int not null default 0`, `profiles.streak_day date`.
  - `items.gift boolean not null default false`, check `not (gift and active)`.
  - `check_in(p_user)` returns `{gift: item|null, counted: bool}`: same advisory lock as `buy_item`; today in `Asia/Ho_Chi_Minh`; same day does nothing; streak +1 if yesterday or already at 30 or more, else 1; at 30 pick an unowned gift (using `shop_closed()` and `tutor_status`), insert into `inventory`, `log_event('gift.streak')`, streak = 0. `service_role` only.
  - `create or replace edit_items` (from `0033_admin_items.sql`) to also set `gift`; ticking sets `active = false`; refuse showing a gift item and gifting `priority_booking`.
- `src/lib/streak.ts`: `checkIn(userId)`.
- `src/components/check-in.tsx` (client) plus a small server action using `requireUser`; rendered in `src/app/layout.tsx` when signed in. Calls on path change and `visibilitychange`, at most once per Vietnam day per open tab; shows the gift message; `router.refresh()` when the day was newly counted so the profile number is current.
- `src/lib/auth.ts`: `Profile.streak`. `src/app/profile/view.tsx` / `page.tsx`: the card.
- `src/lib/shop.ts` (`Item.gift`, `ItemPatch.gift`) and `src/components/admin-items.tsx`: the tick and tag.
- `src/app/privacy/page.tsx`: the line. `docs/decisions.md`: the choices above.

## Verification
- `tests/streak.test.ts`: same day counts once; yesterday adds one; a gap resets; day 30 gives one unowned gift and resets; none available waits and survives a gap; tutor gifts only for tutors; a closed shop is skipped; a gift item cannot be bought, spun or shown.
- `npm test` (erases the local database; re-seed with `supabase/seed/`), `npm run build`.
- By hand in the browser: set `streak = 29`, `streak_day` = yesterday locally, open the site, see the message and wear the item; phone width and dark mode.
- Going live is a separate step needing the owner's yes: back up, run migration 0036, then publish the code.
