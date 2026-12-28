# Talk with Gió: speaking practice without a class

## Why
TalkBuddyNTU makes shy students speak, but only when a tutor has a class open. This lets a student practise alone, on a phone, at any time. It ends by pointing to a class, where a tutor can correct them.

It replaces the "AI speaking mode" at the end of `2026-12-28-class-thread-design.md`.

## Why there is no AI
The first plan had an AI listen, reply and correct. The owner has no budget for paid services, so free listening was tested on 2026-12-28: Groq's two Whisper models, 10 sentences with one deliberate mistake each. The bar, set beforehand, was 7 of 10 mistakes kept.

| Voice | large-v3 | large-v3-turbo |
|---|---|---|
| Mac's English voice | 10 | 10 |
| Mac's Vietnamese voice reading English | 3 | 2 |
| Owner, first set | 1 | 1 |
| Owner, first set, louder | 1 | 1 |
| Owner, natural voice, noise filter switched off | 1 | 1 |

Most sentences were misheard, not only corrected. Gió would have answered things students never said. This was one person on one microphone, and the cause was not found, so it says nothing about paid services or other speakers.

## Approaches
1. **Prepared questions, listen to yourself, compare with a sample answer.** Free, private, no limit. Nobody corrects the student. **Chosen by the owner.**
2. The same, and the student types what they said for an AI to correct. Personal corrections, but about 100 requests a day for the whole site, and text leaves the site. Later, if students ask for corrections.
3. AI that listens. Failed the test above.

## What the student sees
A third tab on Classes, **Talk with Gió**, opens `/speak`. The empty class list links there too.

**1. Choose:** a level (A1-C2, the last one is remembered on the device) and one of 8 topics: Technology, Business, Travel, Education, Job interview, Social media, History, Video games.

**2. Answer 4 questions**
```
Travel, B1                          Question 2 of 4
Gió:  "What did you eat there?"     [ Listen ]
Ways to start:  "I tried ..."   "The best thing was ..."
                  ( Speak )   ->   ( Stop  0:18 )
Your answer  > 0:18                 [ Say it again ]
[ Show a sample answer ]            [ Next question ]
```
- Recording stops by itself at 90 seconds. There is no minimum and no countdown.
- The sample answer appears once the student has spoken, or when they choose "I can't speak now", so a blocked microphone or a quiet library is no dead end.
- Under the sample: "What would you change? Say it again." Listening, changing one thing and repeating is the practice.
- "Next question" always works. A new question drops the old recording.

**3. End:** Gió cheers. Two useful phrases for the topic, each with Listen, then "Another topic" and "Find a class" (the one coral button).

**Wording:** nothing may suggest that Gió listens or judges. The page says: "Only you can hear your recording. It stays on this device."

**No points, ticks, scores or history.** Points come only from attendance.

## How it is built
No migration, no new package, no outside service, nothing sent to the server.

- `src/lib/talks.ts`: the content, typed: 8 topics x 6 levels, each with 4 questions (2 ways to start and a sample answer) and 2 phrases.
- `src/app/speak/page.tsx`: for signed-in people. `?topic=travel&level=B1` picks the set, so Back works and only that set reaches the browser. An unknown value shows the choice.
- `src/app/speak/talk.tsx`: the questions, one at a time.
- `src/components/recorder.ts`: the microphone code moved out of `challenge-card.tsx` and used by both. It keeps today's care: one microphone at a time, given back on leaving, music kept quiet.
- **Listen** uses the browser's own `speechSynthesis` with an English voice. No English voice, no button; the words are always shown. Speech stops when recording starts or the page is left.
- `meetings/head.tsx` (third tab, must fit at 320px), `meetings/page.tsx` (link from the empty list), `privacy/page.tsx` (this recording also stays on the device).

**Look:** the Ocean style of the Classes pages. Gió (`gull.tsx`) waits, and cheers at the end. Learner's English, 44px targets, light and dark, reduced motion, and focus moves to each new question.

## The content
- 48 sets: 192 questions with sample answers, and 96 phrases. Claude writes them; **the owner or a tutor reads them before students see them.**
- The four questions of a set follow each other like a conversation, from easy to harder.
- Sample answers are about 2 sentences at A1 and 5 at C2, use words of that level, and sound spoken.
- No question needs private facts such as health, money or religion. History asks for opinions and stories, not politics.
- **B1 is written first** (8 sets) and read by the owner for tone before the other levels.

## Left to the builder
Button layout, Gió's small lines, and whether levels not yet reviewed are hidden or wait for the release.

## Verification
- **Tests:** every topic and level has 4 questions, 2 ways to start each, a sample answer and 2 phrases; no question appears twice; unknown topics and levels are refused.
- `npm test` (erases the local database), lint and build.
- **Browser**, production build with a fake microphone: a full talk, blocked microphone, no English voice, "I can't speak now", leaving while recording, Back. 320, 390 and 1280px, both themes, reduced motion. Repeat the daily speaking challenge, whose microphone code moves.
- **Real phones:** one iPhone and one Android, for the microphone, playback and Listen.

Going live needs the owner's yes: check that no class is running, then push and open the pull request. The owner merges.
