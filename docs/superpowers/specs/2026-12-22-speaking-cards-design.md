# Speaking cards in the class room (2026-12-22)

## Context
Nothing in the room helps a shy student start speaking. The tutor gets topic cards with starter sentences and a fair "next speaker" pick.

## Approaches for where cards come from
| | Trade-off |
|---|---|
| **Ready set + tutor's own question (chosen by owner)** | Works with no preparation; I write English only |
| Tutor types only | Smaller; tutors must prepare |
| Saved decks | Reusable; about twice the work |

## What people see
- **Tutor** (a "Speaking card" block in the side panel): **New card** (random ready card for the class level, English classes), a box to type their own question (any language), **Next speaker**, **Clear**.
- **Everyone who has joined**: the card above the video with the question, 2-3 starter sentences (ready cards), and the speaker's name. The chosen student sees "Your turn". Updates within about 3 seconds (the existing room refresh).

## How it works
- Migration `supabase/migrations/0035_speaking_cards.sql`: `meetings.card jsonb`, `meetings.speaker_id uuid references profiles`, `signups.turns int not null default 0`. Only new columns, so the live code keeps working.
- `src/lib/cards.ts`: about 10 ready cards per level (`LEVELS`).
- `src/lib/room.ts`: tutor-only `newCard`, `nextSpeaker(presentIds)`, `clearCard`; `roomState` also returns the card and speaker. Next speaker = random among joined students who are in the room with the fewest turns, avoiding the current speaker when there is another. Own question: trimmed, 1-200 characters. Refused unless the caller is this class's tutor and the class is live.
- `room/actions.ts`: server actions through the existing `then()` helper.
- UI: new `room/card.tsx`; tutor controls in `panel-view.tsx` / `panel.tsx` (who is in the room comes from `presence.tsx`); students get the card from the poll `hand.tsx` already runs, so there is no second poll.
- Read the server actions guide in `node_modules/next/dist/docs/` first.

Left out: saved decks, cards in other languages, timer, turn history after class.

## Verification
- Tests: a student cannot draw or pick; turns rotate fairly; an absent or removed student is never picked; empty room and too-long question are refused; students see the card and speaker.
- After publishing: one real run with two devices before the 26/12 demo. If the room misbehaves, use Vercel Instant Rollback.

Risk: the room has no recorded end-to-end test with a real tutor and student, and this publishes a change to it 4 days before the demo.

## Parked and later
- Then, one at a time with their own design: 30-day login gift (30 days in a row, special item), weekly speaking goal, request a class.
- AI feedback and solo practice (with a subscription later): skipped for now by the owner.
