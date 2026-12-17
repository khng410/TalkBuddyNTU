# Room and class page: opening, waiting, dialogs, tutor strip (Part B)

Status: waiting for the owner's approval. Date: 2026-12-17. Follows the class reminder ([design](2026-12-17-class-reminder-design.md)).

## Intent
Nothing around a class should feel like a raw error or a browser pop-up. Today an early click on "Enter the room" ends on an error banner, a student who is early sees an empty video stage, the tutor cannot see at a glance who has arrived, and two actions use the browser's own `confirm()` box. Success: a student or tutor can tell, without clicking, whether the room is open, who is in it, and what a button will do. Matters for the live demo on 2026-12-26.

## Goals
1. **Enter button knows the time.** The class page shows "Room opens at HH:MM" (Vietnam time, `formatVN`) until 10 minutes before the start, then "Enter the room", without a reload.
2. **Waiting-for-tutor screen.** A student in the room before the tutor sees a sea-themed card ("Your tutor hasn't arrived yet", start time) over the stage; it goes away when the tutor's video connection appears.
3. **In-app confirm dialog** replaces both `confirm()` calls in `room/panel-view.tsx` (End meeting; the per-student actions that pass `ask`).
4. **Tutor status strip** in the tutor's room bar: people present out of people booked, minutes to the start or minutes in, and a note when fewer than 70% of the booked are present (the turnout rule in `src/lib/cancel.ts`).

## Non-goals
No database change, no new service, no change to who may join (`mayJoin` in `src/lib/livekit.ts` stays the rule; the 10-minute opening already holds on the server). No change to the reminder mail. No auto-cancel from the strip: it only shows the number.

## Constraints
- Supabase calls were cut to 3 per shop visit; this adds none (the rooms read from LiveKit).
- Existing look: Tailwind, shadcn components, sea theme, Gió the gull (`Gull`, `Empty`).
- Tutor identity is `meeting.tutor_id`; LiveKit identity is the user id (`joinToken`).

## Approaches
- **Who is in the room.** A: ask LiveKit from inside the connected room (live, free). B: poll attendance in the database (lags, extra calls). C: webhooks into the database (too much machinery). **Chosen: A** (Claude's call; the owner handed over the how).
- **Dialog.** Build one on `radix-ui` (already installed; Sheet and Dropdown use it) as `src/components/ui/alert-dialog.tsx`. Only sensible way.
- **Enter button.** A small client component like `Countdown`, given the start time, flipping at start minus 10 minutes. The server still refuses an early join.

## Decided
- Owner wants all four (2026-12-17). Dialog wording: End meeting keeps its existing text.

## Left to the builder (my calls, mark if changed)
- Waiting card sits inside the stage, not a separate page, so the camera and mic choice (PreJoin) still comes first.
- The strip counts LiveKit participants against `joined` signups; the tutor is not counted as a student. A student who drops and rejoins counts once.
- The strip's 70% note shows only while the turnout window is open (minute 15 rule); after that it is just the count.
- Wording in plain English; screen readers get `role="status"` on the strip and the waiting card.
- Tests: the time switch (before, at, after the opening), the count and the 70% note as small pure functions; the dialog by a component test if the repo has a pattern, otherwise by hand in the browser.
