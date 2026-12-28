# Talk with Gió Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student practises speaking alone: 4 questions on a topic, record, listen back, compare with a sample answer.

**Architecture:** The content is typed files read on the server; `/speak` sends one set to the browser. Recording and the spoken questions use the browser only. The microphone code of the daily challenge becomes a shared hook.

**Tech Stack:** Next.js 16, React 19, Vitest, the browser's `MediaRecorder` and `speechSynthesis`.

**Spec:** `docs/superpowers/specs/2026-12-28-talk-with-gio-design.md`

## Global Constraints
- No migration, new package or outside service; nothing recorded is sent to the server.
- No points, ticks, scores or history. Nothing may suggest that Gió listens or judges.
- Learner's English, 44px targets, one coral action per view, light and dark, Reduce motion, no sideways scroll at 320px.
- Read the matching guide in `node_modules/next/dist/docs/app/` before page code, and impeccable's `reference/craft-floor.md` before UI edits.
- Only levels the owner has read are switched on.
- Work on branch `talk-with-gio`. Nothing is pushed or goes live without the owner's yes.

## Review Focus
- "Next question" or leaving while recording, or while the permission question is still open: the microphone is given back and no old recording appears under the new question (Tasks 2, 4).
- The microphone is blocked or missing: the student still gets the sample answer and can go on (Task 4).
- Listen is tapped during a recording's playback, or Speak while Gió talks: only one sound at a time, and Gió is never recorded (Tasks 3, 4).
- Voices load late, or there is no English voice: Listen appears when ready, or never; it does not read English with a Vietnamese voice (Task 3).
- `/speak?topic=x&level=Z9`, a repeated parameter, or a level not switched on: the choice shows, not an error (Tasks 1, 4).

### Task 1: The content and its rules, with B1
**Files:** create `src/lib/talks/index.ts`, `src/lib/talks/b1.ts`; test `tests/talks.test.ts`.

**Interfaces, produces:**
- `type TalkQuestion = { question: string; starters: [string, string]; sample: string }`
- `type Talk = { questions: TalkQuestion[]; phrases: [string, string] }`
- `TOPICS: { id: TopicId; label: string }[]`, ids `technology business travel education job-interview social-media history video-games`
- `TALKS: Partial<Record<Level, Record<TopicId, Talk>>>`, `Level` = `'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'`
- `LEVELS: Level[]`: the levels switched on, in order
- `findTalk(topic: unknown, level: unknown): Talk | null`
- The file starts with `import 'server-only'`: client files import its types only, and get topics and levels as props, so unread levels never reach the browser.

- [ ] Write the failing tests:
  - for every level in `TALKS`: all 8 topics, exactly 4 questions, 2 different starters each, 2 phrases, no empty text
  - no question appears twice in all the content
  - sample length in words: A1 8-30, A2 15-45, B1 25-65, B2 35-85, C1 45-105, C2 50-120
  - `findTalk('travel', 'B1')` has 4 questions; `findTalk('x', 'B1')`, `findTalk('travel', 'Z9')`, `findTalk(['travel', 'x'], 'B1')`, `findTalk(undefined, undefined)` and `findTalk('constructor', 'B1')` are null; a level missing from `LEVELS` is null
- [ ] Run `npx vitest run tests/talks.test.ts`: fails, no module
- [ ] Write the rules and the 8 B1 sets, following "The content" in the spec; the tests pass; commit
- [ ] **Owner stop:** show the 32 B1 questions, samples and 16 phrases in one readable page. Tasks 2-5 go on meanwhile; Task 6 waits for the answer.

### Task 2: One recorder for both pages
**Files:** create `src/components/recorder.ts`; modify `src/components/challenge-card.tsx`.

**Interfaces, produces:**
`useRecorder(options: { max?: number; onOpen?: (open: boolean) => void; onRefused?: () => void })` returning `{ recording: boolean; seconds: number; sound: string; analyser: RefObject<AnalyserNode | null>; start(): Promise<void>; stop(): void; clear(): void }`

- `onOpen(true)` fires when the permission is asked for, as `onRecording` does now. `onOpen(false)` and `quiet('recording', false)` follow on every end: stop, `max`, refusal and `clear()`; otherwise the challenge's "Do the quiz instead" stays locked.
- Each start takes a number; `clear()` and leaving raise it and free the double-tap guard. A late grant, refusal or `onstop` with an old number only stops its own microphone: no state, music flag or callback changes.
- Finishing happens in the recorder's `onstop`, because a phone call or screen lock can end a recording without a tap. `stop()` does nothing when nothing is recording.
- `max` stops the recording at that many seconds. The challenge passes none.
- `clear()` drops the sound, and also cancels a recording or permission question under way: its microphone is stopped and its sound never arrives.
- The hook owns everything `Speak` does today: the double-tap guard, giving the microphone back on leaving, `quiet('recording')`, `quiet('playback', false)` when a sound is dropped, the Safari `resume()`, and revoking sound addresses.

- [ ] Before changing anything, write `~/TalkBuddyNTU-browser-checks/challenge.mjs` against today's code, using the helpers of `room.mjs` (make its 100-second limit an environment variable). The task changes with the date, so run it on a build where `taskOf` temporarily returns `'speak'`; put it back and check `git diff` before each commit. It checks:  Speak shows "Stop", stopping early says "Speak for at least 30", a 31-second recording offers "Get my tick", changing level drops the recording, a blocked microphone shows its message. Run it: passes
- [ ] Move the code into the hook and use it in `Speak`, with no visible change
- [ ] Run `challenge.mjs` again and `npx tsc --noEmit`: both pass; commit

### Task 3: Gió's voice
**Files:** create `src/components/say.ts`; modify `src/components/beat.ts` (the `'voice'` reason); test `tests/say.test.ts`.

**Interfaces, produces:**
- `pickVoice<V extends { lang: string; localService: boolean }>(voices: V[]): V | null`
- `useSay(): { can: boolean; say(text: string): void; hush(): void }`

- [ ] Write the failing tests for `pickVoice`: an `en-US` or `en-GB` voice on the device wins over an online one; other English (`en-AU`) is taken when there is nothing better; `en_US`, as Android writes it, counts; `vi-VN` alone or an empty list gives null
- [ ] Run them: fail. Write both functions; they pass
  - the chosen voice only decides `can` and the utterance's `lang`; `utterance.voice` stays unset, because a Mac lists joke voices as `en-US` too
  - `can` is false on the server and without `speechSynthesis`, and follows `voiceschanged` (`addEventListener?.`, as older Safari lacks it) and a second look on mount
  - `say` cancels what is being said first and keeps the music quiet with a new reason, `quiet('voice', true)`, until its end or error; `hush` and leaving the page cancel it and clear the flag themselves; events of an older sentence are ignored
- [ ] Commit

### Task 4: The page
**Files:** create `src/app/speak/page.tsx`, `src/app/speak/choose.tsx`, `src/app/speak/talk.tsx`; modify `src/lib/next-path.ts` (sign-in may return to exactly `/speak`), `tests/next-path.test.ts`; check script `~/TalkBuddyNTU-browser-checks/speak.mjs`.

**Interfaces, consumes:** `findTalk`, `TOPICS`, `LEVELS` (Task 1), `useRecorder` with `max: 90` (Task 2), `useSay` (Task 3), `Gull`, `Section`, `Button`.
**Produces:** `/speak`, and `/speak?topic=<TopicId>&level=<Level>`.

- [ ] Write `speak.mjs`, with a production build and Chrome's fake microphone:
  - choose Travel, answer 4 questions, reach the end; "Find a class" goes to `/meetings`; Back from a talk returns to the choice
  - "Show a sample answer" is absent before speaking; it appears after a recording, and after "I can't speak now"
  - "Next question" while recording: the microphone is off (`getUserMedia` wrapped to keep its tracks; all `ended`) and the next question has no recording; the same after leaving the page
  - with `getUserMedia` answered by hand: Next while the question is open, then the late grant: its microphone ends, nothing changes, and Speak works on the new question; Stop followed at once by Next brings no old sound
  - the clock moved on 91 seconds: the recording stops by itself and can be played
  - blocked microphone: the message shows, and the sample answer and Next still work
  - with `speechSynthesis` replaced by a stand-in: Speak cancels Gió, Listen pauses the playback, playing the recording cancels Gió, Listen is disabled from the permission question to the end of the recording, no English voice means no Listen button
  - `?topic=x&level=Z9` shows the choice; signed out goes to `/login`
  - no request carries audio; the text says "Only you can hear your recording. It stays on this device."
  - at 320, 390 and 1280px, light and dark: no sideways scroll, buttons at least 44px, one coral action; pictures saved
  - focus lands on each new question, and on the sample when "I can't speak now" goes; Speak, Stop and Say it again are one button; the recording state is announced in a `role="status"`
- [ ] Run it: fails, no page
- [ ] Build the three steps of the spec's "What the student sees". `page.tsx` calls `signedIn('/speak')` and passes one `Talk`; `choose.tsx` keeps the level under `speak-level`, the key the challenge uses, and falls back to B1, as the challenge does; `talk.tsx` calls `clear()` and `hush()` on every change of question
- [ ] `speak.mjs`, `npx tsc --noEmit` and `npm run lint` pass; look at the pictures; commit

### Task 5: The way in, and privacy
**Files:** modify `src/app/meetings/head.tsx`, `src/app/meetings/page.tsx`, `src/app/privacy/page.tsx`.

- [ ] Add to `speak.mjs`: the third tab "Talk with Gió" opens `/speak` from both lists; the tabs fit at 320px with a two-digit request count (10 requests added), two lines allowed (`px-2 sm:px-4 text-center leading-tight`), nothing clipped; with the local classes ended, the empty class list links to `/speak`. Run it: fails
- [ ] Add the tab and the link. `/speak` has its own heading and a link back to Classes, so `Head` stays for the two lists. Privacy: "Your answers in Talk with Gió and in the speaking challenge are recorded on your device only and are never sent to us."
- [ ] `speak.mjs` passes; commit

### Task 6: The other levels
**Files:** create `src/lib/talks/a1.ts`, `a2.ts`, `b2.ts`, `c1.ts`, `c2.ts`; modify `src/lib/talks/index.ts`, `b1.ts`.

- [ ] Apply the owner's B1 corrections, and the same tone to the rest
- [ ] Write one level at a time; `npx vitest run tests/talks.test.ts` passes after each; commit each
- [ ] **Owner stop:** the owner or a tutor reads each level. Add a level to `LEVELS` only once it has been read. B1 alone is enough to go live; the rest can follow.

### Task 7: Final checks
- [ ] Run at the same time, as they do not depend on each other: `npm run lint`, `npx tsc --noEmit`, `npm run build`. Then `npm test` on its own, because its files share one local database, which it erases
- [ ] On the production build: `speak.mjs`, `challenge.mjs`, and `practise.mjs` for the Classes page; Reduce motion on and off
- [ ] Log new decisions from row 386 in `docs/decisions.md`; update the README's feature list if it has one; commit
- [ ] Review of the whole branch; fix the findings
- [ ] **Owner stop:** ask before pushing, and not before the owner has approved B1. Check that no class is running; no backup or migration is needed; push and open the pull request; the owner merges
- [ ] On the live site: a full talk on an iPhone and an Android, checking the microphone, playback and Listen
