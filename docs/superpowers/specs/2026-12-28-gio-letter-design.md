# A letter from Gió: design

Date: 2026-12-28. Status: **approved by the owner**, built on branch `gio-letter`. Decisions 378-397. First of three releases; the sea map and the living reef each get their own design.

## Why
Students cannot see how they are doing, and nothing tells them what to do next. The facts are stored but spread over many pages.

## What a student sees
At the top of **My classes**, a bottle with a letter, one a week (from Monday, Vietnam time). Opening it the first time asks whether an AI may help. The letter has: the numbers of the last 4 weeks, what Gió noticed, one mistake to catch from the tutors' notes, one dare, and a button to do it. Later that week the letter is folded and the slip with the dare and the button stays; older letters are below. Settings has the same choice.

Someone who has not been to a class as a student gets no letter.

## Rules
- Facts come from classes the student was booked in and came to. The button leads to the first thing possible now: waiting practice cards, the next booked class, finding a class, today's challenge.
- Sent to the AI, only after a yes: topics, languages, levels, counts, up to 40 lines of tutors' words and mistakes, the next class's topic. Never: name, email, ids, private notes, chat, ratings, flags.
- The AI's answer is dropped, and the letter by our rules stays, if it is unfinished, refused, too long, has a link, or names a line or step that is not in the list.
- It never judges how well someone speaks: classes are not recorded.

## Approaches
1. **Written on opening, our letter first (chosen).** Pays only for letters that are read; works without AI.
2. A weekly job for everyone. Lost: pays for unread letters and needs a schedule.
3. Rules only. Free, but the owner wants AI-written tips; it remains as the fallback.

## Left out
Charts, emails about a letter, writing one again, an admin page, letters in Vietnamese.

## Before going live
- The AI is DeepSeek V4.1 Flash through Vercel AI Gateway (decisions 393-397): `AI_GATEWAY_API_KEY`, run only by Baseten, Together AI or Fireworks AI, no training. Do not buy credits: that ends the free $5 a month.
- The trial passed on 2026-12-28: DeepSeek wrote 10 of 10 usable letters and the owner found them good. To repeat it: `LETTER_TRIAL=1 npx vitest run tests/letter-trial.test.ts` with a real key writes 10 letters for made-up students. The owner reads them. Bar: no false statement, and at least 8 of 10 good enough to send.
- Backup, migration 0043, the gateway key in Vercel, then the code.
