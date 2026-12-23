# Settings page

## Context
Settings are buried on Profile, between the photo and the items. The owner wants a separate page and more control for each person, with room for music later. After this, Profile is only about how others see you, and `/settings` holds the choices. "Reduce motion" will also stop everything it promises to stop.

**Decided by the owner**
- Move to Settings: reduce motion, class reminder, personal Google account link.
- New: class sounds, Light / Dark / System, reminder 10 / 30 / 60 minutes before.
- Way in: gear button on Profile, plus a line in the phone's slide-out menu. No new tab or desktop link.
- Reminders: one "sent" mark per person. Rejected: three rounds per class (double or missed emails), scheduling at booking (every change must fix waiting emails).
- Fix script-driven movement in this work.

- Music: about 20 songs by Kevin MacLeod (incompetech.com), built right after Settings as its own release (see "Next: music").

**Not included in this release:** the music player, empty "coming soon" rows, switches for other emails (cancellations and warnings must arrive), settings synced between devices.

## The page
```
Settings
On this device      saves at once, in this browser
  Appearance        ( Light | Dark | System )
  Reduce motion     [ ]
  Class sounds      [x]     <- music joins here later
Emails
  Class reminder    [ 10 minutes before v ] [Save]    Off / 10 / 30 / 60
Account
  Keep my account after graduation   [Link a personal Google account] or address + [Remove]
```
Mode: Operate. Keep the current look (cards, tokens, `SubmitButton`, `ErrorBanner`): three cards, one per group, with rows inside. 44px targets, native radio / checkbox / select, one column on a phone. No reef, like other form pages.

## Steps

**0. Base.** The motion tick box is uncommitted on `events-ink`, and this work builds on it. Commit that work locally (without `.impeccable/` and `.codex/`), then branch `settings-page` from it. Save this design to `docs/superpowers/specs/2026-12-23-settings-page-design.md`. Read the relevant Next guides in `node_modules/next/dist/docs/` and Impeccable's `craft-floor.md` before UI edits.

**1. Reminder time (tests first).** New `supabase/migrations/0039_reminder_time.sql`:
- `profiles.remind_minutes int not null default 10 check (in 10, 30, 60)`. Keep `remind_by_email` as the on/off switch, so the code now online keeps working.
- `signups.reminded_at`, filled from the class's mark for classes already reminded. `meetings.reminded_at` now means the tutor's mark.
- `rearm_reminder()` also clears the marks of that class's signups.
- `queue_reminders()`: same name and return value. Marks and queues tutor and students separately, each by their own minutes, still in one statement. The email links to `{site}/settings`.
- Booked (or created the class) later than the chosen time: fall back to 10 minutes before. Later than 10 minutes: no email, as today. Use `coalesce(confirmed_at, '-infinity')` for old bookings.
- Repeat the revoke and the `service_role` grant.

`src/lib/reminders.ts`: `setRemindByEmail` becomes `setReminder(userId, minutes | null)` and refuses any other value. `src/lib/auth.ts`: `remindByEmail` becomes `remindMinutes: number | null` (null = off).

**2. Page and move.**
- New `src/app/settings/page.tsx`, using `signedIn('/settings')` and `act('/settings', ...)`. Check `lib/next-path.ts` and `proxy.ts` accept the route.
- Move `link-card.tsx` and `reminder-card.tsx` there. Remove `keep`, their actions and `MotionCard` from `profile/page.tsx` and `view.tsx`. Add the Settings button beside "Your profile".
- Change `/profile` to `/settings` in `src/lib/accounts.ts`, `src/app/auth/linked/route.ts` and the graduation tip in `src/app/meetings/page.tsx`. The gift links stay on Profile.
- `header.tsx`: pass the extra Settings link to `MobileNav` only. `tab-bar.tsx`: Profile stays lit on `/settings`. `on-play-pages.tsx`: add `settings`.

**3. Device settings.**
- Appearance: radio group on next-themes' `theme` / `setTheme`, drawn only once the browser's choice is known. The header button stays.
- Sounds: move `isMuted` / `onMuteChange` out of `room/notices.tsx` into `src/components/muted.ts`, used by both the room button and Settings. Same `muted` key, so existing choices survive.
- Motion: help text says the device's own reduce-motion setting also counts.

**4. Reduce motion everywhere.**
- In `src/components/still.tsx`, export `isStill()` (tick box or device setting; reads `localStorage`, because page effects run before the footer sets the attribute) and a `useStill()` hook that follows both. The tick box keeps showing only the person's own choice.
- Replace the direct `prefers-reduced-motion` checks: `hero.tsx` (starts `sea-wind.ts` and `sea-gio.ts`), `hero-animals.tsx`, `sky-words.tsx`, `login/shore-life.tsx`, `tap-gull.tsx`, `reef.tsx`, `wheel.tsx`, `wheel-gio.tsx` (drop its own copy), `theme.tsx`, `ink-sea.tsx`. Effects depend on `still`, so their existing cleanup stops them at once when ticked.
- `home.tsx`: `MotionConfig reducedMotion={still ? 'always' : 'user'}`.
- `globals.css`: `data-still` pauses animations inside the sea but leaves transitions running, so the wheel would keep turning after its result shows. Shorten those too, and make sure no paused entrance hides the wheel's result.

**5. Words.** README (reminder row, folder list), privacy page (reminder choice, date), `docs/nop-bai/thiet-ke-he-thong.md` step 5 (the Word copy is not rebuilt), and new rows in `docs/decisions.md` from 287.

## Verification
- `tests/reminders.test.ts`: the `due` helper also backdates `confirmed_at`. New cases: 10 / 30 / 60 each at their own time and only once; tutor and student with different times; changing the time after an email sends no second one; moving a class re-arms both; late booking falls back to 10; inside 10 minutes gets none; bad value refused; email links to `/settings`.
- `tests/google.test.ts`: expect `/settings`. A small test for `isStill()`.
- `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`. The tests wipe the local database, so re-seed items afterwards. Apply 0039 locally with a small script, since local `db push` fails.
- In a browser, at phone and desktop width, light and dark: every control survives a reload; System follows the device; sounds agree with the room button; keyboard and focus work. With Reduce motion ticked: home, sign-in, wheel (spin once, result visible), Events and the reef are still, and unticking starts them again.
- Linking a real Google account needs the owner to try it.

## Next: music (separate short plan after Settings; nothing here is built now)
- **Songs:** the owner picks about 20 on incompetech.com and downloads them by hand. NCS was dropped: its terms don't allow use outside creator platforms without written agreement.
- **Licence:** CC BY 4.0. Check it on each track when choosing. Show a visible credit for every song: title, "Kevin MacLeod (incompetech.com)", "Licensed under Creative Commons: By Attribution 4.0", with the licence link. Place: the song list in Settings, plus the About page. The site's FAQ doesn't mention website players; the licence itself covers copying and sharing.
- **Size:** about 77 MB at 128 kbps, 4 MB a song, loaded only when played. Where the files live is decided in that plan; not in git.
- **Proposed behaviour, to confirm then:** off until play is pressed; on/off, volume and song choice in Settings, remembered on the device; keeps playing between pages with a small pause button in reach; stops in the class room and while a speaking challenge records.

## Going live (only with the owner's yes)
Check for live or soon-starting classes, back up, dry-run and apply 0039, then push, open the PR and have the owner merge. Merge soon after the migration: until then, new reminder emails link to a page that isn't online yet. This branch also carries the unpublished Events work, so publish that first or together.
