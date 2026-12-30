# My progress page and a full Vietnamese interface

## Context

A reviewer asked for three things now, and one if time allows:
1. **Personal practice statistics:** sessions, speaking turns, speaking time, words learned, progress by week.
2. **A complete Vietnamese interface.**
3. **Check edge cases:** lost connection and rejoining, several people booking the last seat, the tutor leaving mid-class, a student who never speaks, and the points in each.
4. AI feedback on pronunciation and grammar, and personal suggestions. **The owner's choice: only write this down as future work.**

What exists today:
- Classes attended, minutes in class and turns (`signups.turns`) are stored. Words known are in `word_memory`, but without the date they were learned.
- **Speaking time is not measured anywhere.**
- Only the home page is in two languages (`src/components/lang.tsx`, lost on reload). An older decision kept the rest in English; this plan replaces it.

Decided by the owner (2026-12-30):

| Question | Choice |
|---|---|
| Speaking time | Measure real talking in the student's browser and send only the seconds |
| Vietnamese covers | All student and tutor pages, the room, errors, emails, privacy. Admin stays English |
| First language | Vietnamese; the EN / VI choice is remembered |
| Where the statistics go | Own page in the sea style |
| A student who never speaks | Marked and left unticked in the tutor's points list; the tutor decides |
| The tutor drops out | Students get a message; the point rules stay |

Two pull requests, **progress first**: speaking time can only be collected from the day it goes live.

## Release 1: My progress (branch `my-progress`)

### Language base
- New texts are written as pairs where they are used: `t('My classes', 'Lớp của tôi')`, with `useT()` / `getT()`. No new package and no key files; TypeScript refuses a missing translation.
- **In release 1 both always answer English**, and the home page switch stays as it is. Otherwise a visitor who chose VI would get mixed pages after signing in, with no switch to go back. The cookie comes in release 2.

### Migration `0047_progress.sql` (additions only; the live version keeps working)
- `signups.spoken_seconds int` (null = not measured) and `word_memory.learned_at timestamptz`. Existing words stay null; the default `now()` is set afterwards, for new rows.
- Function `add_speech(p_user, p_meeting, p_seconds)`: one update, only for a joined seat, from `starts_at` on, in a class that is scheduled, live or ended under 2 minutes ago. Each report is limited to 0–60 s; the total never exceeds `greatest(0, time since starts_at)`. Revoke `execute` from `public`, `anon`, `authenticated`; grant it to `service_role`.

### Measuring speech
- A small component beside `MicState` in `src/app/meetings/[id]/room/room.tsx`, for students only (`preview`). From `startsAt` on, once a second, it adds 1 if the room is connected, the microphone is on and LiveKit marks the local participant as speaking. Checking all three stops a lost connection from counting silence.
- It sends with the existing `poll()` (`src/lib/poll.ts`) every 20 s and on leaving, at most 60 s at a time. Seconds are dropped from the queue only when the action says they were stored. The first report is sent even at 0, so "was silent" differs from "not measured".
- Accepted and written in a comment: closing the page can lose up to 20 s; a stored report whose answer is lost can count twice, within the cap.
- New action in `room/actions.ts`. Errors never disturb the class. The site never refuses points because of this number: a browser's number can be wrong or faked.

### Statistics
- New `src/lib/progress.ts`, a pure function `weekly()` plus a loader. Reuse `attendedClasses()` and `weekOf()` (`src/lib/letter.ts`, add `spoken_seconds` to its select) and `wordsOf()` (`src/lib/word-memory.ts`, add `learned_at`). `wordsOf` is safe for 50 classes at a time, so call it in groups of 50.
- Weeks run Monday to Sunday, Vietnam time; the last 8 are shown.
- Words practised before the reef have no row yet: their date is `practised_at`, and `knowWord` / `practisedAll` write that date when they first store them. Otherwise old words would appear as learned this week.
- Words = cards of kind `word` known at least once. Words without a date count in the total, not in a week.

### Page `/progress`

```
My progress                      Only you can see this
 12 classes · 34 turns · 48 min speaking · 6 h 10 in class · 57 words

This week so far, compared with last week
 Classes 2 (+1) · Turns 7 (+3) · Speaking 9 min (+4) · Words 6 (−2)

[Classes] [Turns] [Speaking] [Words]      last 8 weeks
   ~ waves, one per week, height = value, number on each ~
 Show as a table ▸
```

- One measure at a time, chosen by link (`?show=`), because the units differ. The table gives the same numbers to screen readers.
- Changes are plain numbers, with no red and no grade. Older classes say "speaking time was not measured before <release day>".
- Before the first class: the existing `Empty` with a link to Classes.
- Counts classes joined as a student; a tutor's hosted classes are not included.
- Linked from My classes, Profile and the phone menu. The desktop bar is already full.
- Load `impeccable` (its craft floor) and `dataviz` before drawing; reuse the sea colours in `DESIGN.md`.

### Edge cases in a class

| Situation | Today | Change |
|---|---|---|
| Lost connection, rejoin | Time away does not count; stays are added up; 75% of the tutor's time is needed (`settle.ts`) | Test only: drop, return, points |
| Many book the last seat | One at a time, by a lock in `book()`; tested with two people | Test with ten at once |
| Tutor leaves | Room stays open; counts from 30 tutor minutes in total; time without the tutor is ignored | Message to students, and tests |
| Everyone drops, for example at minute 26 | The room finishes 5 minutes later, the class closes uncounted and nobody can return | Fix: `roomFinished` (`attendance.ts`) closes only once the **tutor's** minutes reach 30; otherwise the class stays open until minute 60 |
| The "left" message from the video server is lost | That stay runs to the end of the class, so someone absent can look present | Known limit, written down: rare, since LiveKit sends it again |
| Student never speaks | Paid if present, unless the tutor unticks them | Mark in the tutor's list |

- **Tutor's points list** (`logbook.tsx`): a student with `spoken_seconds = 0` starts unticked, marked "No speech detected. Tick if you heard them." with the number of turns given. Turns do not clear the mark: they count when the tutor picks someone, even if that student passes. `null` (not measured) stays ticked. Add both columns to `listSignups()`. The tutor sees the mark, not the seconds. With no list after 24 hours, everyone present long enough is still paid.
- **Tutor away** (`waiting.tsx`): once the tutor was seen and has been gone 10 s **while the student is connected**: "Your tutor is away. Please wait; they may come back." Start `seen` as true when the class is already live, so a student who reloads does not read "hasn't arrived yet". It must not cover the video buttons.
- **Tests, points included:** drop and return above and below 75%; a tutor gone for good at minute 20 (nobody is paid) and at minute 40 (students are judged on those 40); a tutor who returns and passes 30 minutes in total; a silent student ticked, unticked and after 24 hours. A failing test is a bug to fix at its cause.

### Privacy page
Add: we store how many seconds you spoke in each class, worked out from the video service's speaking signal; never the sound. Only you see the number; the tutor sees only a mark when no speech was detected.

## Release 2: Vietnamese everywhere (branch `vietnamese`)

- **Language cookie:** read the Next.js guides on `cookies` and internationalization in `node_modules/next/dist/docs/` first. A `lang` cookie read on the server and passed to a provider in `layout.tsx` replaces the in-memory store in `lang.tsx`. The privacy page's "cookies only to keep you signed in" changes with it.
- **Switch the default** to Vietnamese and show EN / VI on every page. On a phone, when signed in, it sits in the menu. Also in Settings under "On this device". `<html lang>` follows it.
- **Pages:** the same `t(en, vi)` change across `src/app` (not `admin`) and `src/components`, for example `meetings/page.tsx`, `room/card.tsx`, `header.tsx`, `tab-bar.tsx`, `word-reef.tsx`, `sea-chart.tsx`. Include `aria-label`s, page titles and empty states.
- **Texts built in `src/lib`:** `room-clock.ts`, `notices.ts`, `word-reef.ts` (`coralState`), `island.ts`, `letter.ts` (steps), `poll.ts`, `autosave.ts`, `request-rules.ts`, `tutor-options.ts`, `shop-view.ts`. The language is a last argument, English by default, so tests and scheduled jobs keep working. The automatic cancel reason is stored in English and translated when shown.
- **Labels used by code:** `nav[aria-label='Pages']` (`globals.css:839`) and `[aria-label^="Play with"]` (`shore-life.tsx:50`) become `data-` attributes before their labels are translated.
- **Dates and counts:** `src/lib/time.ts` formatters take the language. `count()` stays for English.
- **Error messages** (about 120 in code, 90 in the database): keep English in the code, the log and the tests. New `src/lib/messages-vi.ts` maps each to Vietnamese, with patterns for those holding a name or number. Keep English in `?error=` too, and translate in `ErrorBanner` (admin pages opt out); this also covers sign-in errors. Where an action returns `{ error }` shown without the banner, translate at that spot. Match the text after `db.ts` changes "meeting" to "class".
- **Emails** (about 11, written inside database functions): `src/lib/mail.ts` uses the same map and sends Vietnamese first, English below. No change to the database.
- **Video room:** LiveKit's ready-made layout has fixed English words (Microphone, Camera, Share screen, Leave, Connecting, Disconnected), also as button names for screen readers. Replace `VideoConference` with our own small layout built from LiveKit's public parts, without its hidden chat. Pass Vietnamese labels to `PreJoin`.
- **Gió's letter:** new letters are written in the reader's language, by the rules and by the AI (one line in the `gio-writes.ts` prompt). Older letters stay as written.
- **Stays English on purpose:** speaking cards, quiz questions, what tutors type, shop item names, the shared-win picture (one cached picture for everyone), admin.
- **Wording:** friendly "bạn"; tutor = "trợ giảng", as in the documents; reuse the home page's terms. The owner reads the text through before going live.

## Notes and documents (with each release)
- `docs/superpowers/specs/2026-12-30-progress-vietnamese-design.md`: this design. `docs/decisions.md`: every choice above with its reason.
- `docs/nop-bai/mo-ta-san-pham.md`: describe the statistics and the edge-case table above; remove "Phần lớn giao diện bên trong bằng tiếng Anh" (line 199) and the Vietnamese interface from future work. Update the language line in `PRODUCT.md`.
- **Future work, AI:** pronunciation feedback, grammar feedback on the student's own speech, personal practice suggestions. Note what is missing: consent, turning audio into text, a cost limit. Also note that Gió's weekly letter already uses AI to explain one mistake from the tutor's notes and suggest a next step.

## Verification
- **Tests:** `weekly()` (week edges in Vietnam time, empty weeks, unmeasured classes); `add_speech` (limits, wrong person, ended class); every `AppError` and `raise exception` text that users can meet has a Vietnamese entry; both email languages. Then `npm run lint`, `npm test`, `npm run build`.
- **Browser**, on a production build with new scripts modelled on `chart.mjs` and `room.mjs` in `~/TalkBuddyNTU-browser-checks`:
  - a fake microphone in a class raises the seconds, and a muted one does not;
  - the tutor's connection cut and restored: the students' card appears and goes away; a silent student is unticked in the points list;
  - `/progress` with no, little and much data, in light, dark and reduced motion;
  - every student and tutor page in Vietnamese at 320, 390, 1024 and 1440 px: nothing cut off, no leftover English;
  - the language survives a reload and signing out.
- **Also check:** a student who joins before the tutor; one who reloads while the tutor is away; everyone dropping at minute 26 and returning; a word from a class practised before the reef; more than 50 classes; a failed Google sign-in in Vietnamese.
- Older browser scripts find buttons by English words, so they set the English cookie in release 2.
- **AI letter in Vietnamese:** a short trial with `tests/letter-trial.test.ts`, read by the owner.
- **Going live, only with the owner's yes each time:** back up, dry-run, apply 0047 to the live database, then push and open the pull request. The owner merges.
- **Still needs people:** speaking time in one real class on phones, where noise can count as speech.
