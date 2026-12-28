# Living reef on My classes

Status: **brief approved by the owner and built on 2026-12-28, not online yet.** Decisions 408-423.

## Context
Last of the three student dashboard releases (decision 378), after Gió's letter and the sea chart, both live. Today a student practises the words of one class once (`signups.practised_at`), and nothing brings those words back, so they are forgotten. The reef gives a reason to return between classes: two minutes, on a phone.

## Decided by the owner (2026-12-28)
- Purpose: bring words back after growing gaps.
- Shape: one coral for each class.
- Practice: a short mix of up to 10 cards from all classes, on the reef itself.

Everything below was proposed by Claude and approved with this brief.

## Job
A student opens My classes, sees that some corals need them, says up to 10 words aloud, and sees the reef recover. Mode: Operate, in the site's existing look (`DESIGN.md`). No scores, points or streaks.

## Layout
Order on the page: letter, **reef**, sea chart, search, list. The reef comes before the chart because it has something to do today. A "Go to your classes" link under the page title jumps to the list, which is now further down.

```
Your word reef
Words from your tutors' notes. Say them aloud to keep them.

   \|/        _Y_         .        \|/ ><>
  Food       Travel     Jobs      Music
 all known  3 today    8 new     all known

[ Practise 10 cards ]   about 2 minutes
All corals (14)
```

- Shows the 6 newest corals: 3 across on a phone, 6 on a computer. "All corals" opens the rest.
- During practice the card opens under the corals, and the coral of that card's class is outlined. Reef, card and buttons fit one phone screen.

## Look
- Woodblock like the sea chart: flat colours, one ink outline, fish-scale waves, sand below; a night version.
- A coral grows with the share of its words known at least once: bud, small, large, full. When all are known, a fish moves in.
- Words due again turn its tips pale. It **never shrinks or dies**: a break from the site is not punished.
- The state is always written too ("3 today"), never colour alone.
- Only the fish and the coral that just grew move; both are still under Reduce motion.
- The decorative reef at the foot of the page is hidden on My classes, so there are not two reefs.

## How words come back
| Answer | Next time |
|---|---|
| "I know it" at once | after 3 days, then 7, 21 and 60; after that the word rests |
| "Again" | later in this round; then it starts over at 3 days |

- A round takes new words from the newest class first, then the words that have waited longest.
- The button never shows a backlog: at most "10 cards". After a round, "Practise 10 more" appears if more are due.
- Each "I know it" is saved at once, so leaving halfway loses nothing.
- Classes practised before this release count as known from that day, so nobody starts from zero.
- When every word of a class is known, its practice reminder on the Classes page goes away too.
- If a tutor changes a line, it counts as a new word.

## Taps
| Tap | Result |
|---|---|
| Practise 10 cards | The round starts on the reef |
| A coral | That class page, at its practice cards (`/meetings/<id>#practise`) |

The button is teal: the letter already has the page's one coral-coloured button.

## States
- **No class with words or mistakes in the notes:** no reef at all.
- **Nothing due:** "Nothing to practise today. 6 words come back on 31 Dec." No button.
- **Round finished:** Gió cheers, the changed corals grow, and the next date is shown.
- **Save failed:** the card stays, with "Try again".
- **Reef cannot load:** the page opens without it, as with the chart.
- **While searching, and from page 2:** hidden, like the letter and the chart.
- **Range:** 1 to 50 classes with up to 20 cards each. Only the newest 50 are read.

## Rules
- Only finished classes the person came to as a student; taught classes do not count.
- Every coral is a real link of at least 44 px; it all works by keyboard and screen reader and fits 320 px. Focus moves to each new card.
- The server checks that the student took part and that the card exists. A card that is not due changes nothing, so a repeated tap is harmless.

## Left out
Points, streaks, reminder emails, AI, students adding their own words, sound, comparing students.

## For the build
- **Database:** migration `0044_word_reef.sql`, one new table `word_memory` (`user_id`, `meeting_id`, `card`, `step`, `due`), closed to the browser like `letters` in `0043`. `card` is a hash of the line, so the tutor's text is not copied. It goes on the live database before the code, and only with the owner's yes.
- **Reuse:** `practiceCards`, `markPractised` (`src/lib/practice.ts`), `attendedClasses` (`src/lib/letter.ts`), `tookPart` (`src/lib/memo.ts`), the card flow in `src/components/practice.tsx`, `Gull`, `Fold`, `.seigaiha`, and the colours of `.sea-chart`.
- **New:** `src/lib/word-reef.ts` (rules, no database), `src/lib/word-memory.ts` (reads and saves), `src/components/word-reef.tsx`.
- **Change:** `src/app/my-meetings/page.tsx` and `actions.ts`, `src/components/on-play-pages.tsx`, and one line on the privacy page about what is remembered.

## Verification of the build
- Rule tests: the gaps, "Again", the order of a round, coral sizes, older practised classes, a changed line.
- Database tests: only those who took part can save; a repeated save changes nothing; two students do not mix.
- Browser script `reef.mjs` beside `chart.mjs`, at 320, 390, 768 and 1280 px, light and dark: a full round, leaving halfway, a lost connection, focus, Reduce motion.
- Screenshots to the owner before any push, then a look on a real phone.
