# One thread through the class: prepare, speak, practise

## Context
TalkBuddyNTU exists to help shy students speak, but the class screens leave them alone at the hard moments:
- **Before:** a booked student sees only the time, tutor and seats. Nothing says what they will be asked.
- **During:** a student who is stuck on their turn cannot pass or ask for help. The tutor cannot write notes in the room, only on the class page. Nobody sees how much time is left.
- **After:** the tutor's words are plain text with nothing to do. The rating form comes back blank after rating. "Find your next class" shows only to those with no points.

These come from reading the code. No real class with a tutor and three students has run yet.

**Outcome:** the same questions and words follow the student from the class page, into the room, to a 2-minute practice afterwards.

**Owner's decisions (28 Dec 2026):** improve all three stages with one thread; class improvements first; then an AI speaking mode as its own project (see the end).

## Approach
Use the existing cards, notes and private notes, plus a few new columns. Not chosen: screen fixes only (nothing carries over between stages), or a full word-bank with its own tables and review schedule (much more work before one real class has run).

## What people will see

### Release 1: in the room
```
Student's turn                          Tutor's side panel
+----------------------------------+    [ Chat ] [ People 4 ] [ Notes ]
| Your turn!                       |    Useful words
| What did you do last weekend?    |    | boarding pass = the lu len may bay |
| "Last weekend I ..."             |    Common mistakes
| [ Help me ]  [ Pass this time ]  |    | I go yesterday -> I went yesterday |
+----------------------------------+    What to practise next      Saved
```
- **Help me** tells only the tutor ("An would like help"). **Pass this time** ends the turn; only the tutor sees that it was a pass. It counts as a turn, so the same student is not picked again at once. No flag, no lost points.
- **Notes tab for the tutor**, saving by itself. **My notes tab for students**, the same private note they keep after class.
- **Time left** in the top bar for everyone ("25 min left", then "Time is up"). The tutor also sees how long the current turn has lasted; students do not, to avoid pressure.

### Release 2: before class
- **Get ready** on the class page, for booked students and the tutor: up to 5 questions the tutor wrote. If there are none and the class is in English, 3 ready cards for the level, with sentence starters.
- Under it, **My notes**, private, to write ideas in. The same text appears in the room.
- The tutor adds the questions in the class form (optional) and can show each one in the room with one tap.
- **Your next class** on the Classes page shows when the room opens, then "Enter the room", for the nearest class.

### Release 3: after class
- **Practise** on the finished class: one card at a time from the tutor's words and mistakes. Say it aloud, tap to see the answer, then "I know it" or "Again".
- The Classes page shows **"Practise from your last class"** for 7 days, until it is done. This also tells students that notes have arrived, without using up the 100 emails a day.
- After rating, "Thanks for rating" replaces the form.
- Every finished class ends with the next step: your next booked class, or "Find your next class".
- No points for practice; points come only from attendance.

## Left alone
- Booking stays in two steps (hold, then confirm in 10 minutes). It was an early design decision; review it after the real class.
- No email when notes arrive, no recording, no speaking-time ranking, no new package.

## How it is built

**Migration `supabase/migrations/0042_class_thread.sql`** (only new columns, so the current live code keeps working):
- `meetings.questions jsonb not null default '[]'`, `meetings.turn_at timestamptz`, `meetings.turn_sign text check (turn_sign in ('help','pass'))`
- `signups.practised_at timestamptz`

**Release 1**
- `src/lib/room.ts`
  - `signTurn(userId, meetingId, 'help' | 'pass')`: one update that matches only while `speaker_id` is the caller, so a late tap cannot affect the next speaker.
  - `nextSpeaker` sets `turn_at` and clears `turn_sign`. `clearCard` clears both.
  - `newCard` stops rewriting `speaker_id`, so a new card cannot give the turn back to someone who passed. It clears a "help" sign but keeps a "pass".
  - `roomState`: a passed turn is over for the student who passed; classmates keep seeing the turn until the tutor moves on, or they could tell. Only the tutor gets the sign and `turnAt`; the student gets `helpAsked`.
- `src/lib/notices.ts`: tell the tutor about help and pass.
- `src/lib/room-clock.ts`: `timeLeft(startsAt, lengthMin, now)`, used by `strip.tsx` and a small label for students.
- `src/lib/memo.ts`: `saveStudentNote` also accepts a booked student before and during class; after class the "took part" rule stays; cancelled classes are refused. Add a reader for one's own note.
- New `room/notes.tsx`: autosaving text boxes for both roles (1.5 s after typing stops, on leaving the box, and when the room closes), with "Saved" or an error that keeps the text. New actions in `room/actions.ts` follow the existing result style.
- `room/card.tsx`, `panel-view.tsx`, `panel.tsx`, `hand.tsx`, `room/page.tsx`, and the `--room-card-space` heights in `globals.css`, so the video still fits on a phone when the two buttons show.

**Release 2**
- `src/lib/cards.ts`: `prepFor(meeting)` returns the tutor's questions or 3 ready cards, always the same 3 for one class. `newCard` keeps the starters when a shown question is a ready one.
- `src/lib/meetings.ts` and `src/app/meetings/fields.tsx`: read and check questions (at most 5, 200 characters each). They stay editable for requested classes, because students did not agree to them.
- `class-builder.tsx` (one text box, one question per line), `[id]/page.tsx` (Get ready), `CardControls` (tap to show), `meetings/page.tsx` (reuse `RoomDoor`).

**Release 3**
- New `src/lib/practice.ts`: `practiceCards(notes)` reads one item per line, split at `=`, `->`, `→`, `:` or a spaced ` - `. A line with no separator becomes a card with no hidden side. At most 20 cards.
- New `src/components/practice.tsx`, shown in `logbook-view.tsx`; an action sets `practised_at` for someone who took part.
- `src/lib/safety.ts`: `hasRated`. `logbook.tsx`: thanks message and next step.
- `meetings/page.tsx`: the practice reminder.

**Design rules:** follow `DESIGN.md`: short English, one kind of coral action per view, 44px touch targets, Reduce motion, light and dark. Load impeccable's `craft-floor.md` before UI edits, and the matching Next.js guide in `node_modules/next/dist/docs/` before code.

## Steps
1. Save this design as `docs/superpowers/specs/2026-12-28-class-thread-design.md`, log the decisions in `docs/decisions.md`, then write the detailed task plan (writing-plans skill).
2. Build each release on its own branch, tests first, each with its own review and pull request.
3. Update the privacy page: private notes may now be written before class, and asking for help or passing is stored for the current turn.
4. Going live needs your yes each time: check that no class is running, back up, apply 0042 before the first release's code, then open the pull request. You merge.

## Verification
- **Tests** (`room`, `memo`, `meetings`, `notices`, `room-clock`, and a new `practice` test):
  - only the current speaker can ask for help or pass, and a late tap changes nothing;
  - a passed student is not picked next while others are present, and other students never see that they passed;
  - a student cannot read another's private note or write in a class they are not booked for;
  - question limits hold; practice lines split correctly, including Vietnamese text and hyphenated words.
- Run `npm test` (it erases the local database), lint and build.
- **Local browser, tutor and student side by side:** prepare, enter, take a turn, ask for help, pass, write notes, end the class while still typing, practise, rate. Check at 320, 390 and 1280px, light and dark, with Reduce motion.
- **On the live site:** one real class with a tutor and three students on real phones, including an iPhone. Do this after release 1; what you learn may change releases 2 and 3.

## Next project: AI speaking mode (separate design, not built here)
Agreed: the student picks a level and one of 8 topics (technology, business, travel, education, job interview, social media, history, video games), then has a short spoken conversation. The AI asks, the student answers over 3-4 turns, about 2 minutes of speaking in total, then gets feedback.

Proposed, to confirm in that design: English only, A1 to C2, 3 sessions a day, no points, a monthly spending limit, consent before the first recording, audio deleted once it is text. Estimated at about 1 US cent a session from listed prices on 28 Dec 2026. Feedback cannot judge pronunciation, and speech-to-text may hide mistakes, so test it with real student voices first.
