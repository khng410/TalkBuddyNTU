# Microphones, cameras and raised hands in class

Approved by the owner on 2026-12-14. Replaces "students join with mic off and raise a hand to speak" from the
stage 1 design.

## Why
Students practise speaking. Having to ask before every sentence gets in the way.

## What people see
- **Student:** a preview screen before entering, with mic on/off and camera on/off; the camera starts on.
  Both can be changed during class. "Raise hand" / "Lower hand" is always on screen.
- **Tutor:** for everyone: All mics off, Allow all mics, All cameras off, Allow all cameras. For one student:
  Mic off / Allow mic, Camera off / Allow camera, Lower hand, Remove. Raised hands are listed first.
- "Off" switches it off and keeps it off. "Allow" lets the student use it again; only the student switches it on.

## Rules
- Mic and camera are allowed for every booked student unless the tutor turned them off.
- Turning a mic off or on does not change the raised hand. Only the student or "Lower hand" does.
- "All" applies to every booked student, in the room or not, and to anyone who books that class afterwards, until
  "Allow all".
- Points: the tutor's list has every booked student ticked; a student is paid only if ticked and present long
  enough. With no list within 24 hours, everyone present long enough is paid.
- The class memo no longer shows "Spoke": the app cannot know it.

## Approaches
- Preview screen before joining (chosen): the student decides before anyone hears them. Uses LiveKit's own.
- Join muted and use the control bar: less code, but no choice before entering.
- Points by raised hand only (rejected): misses people who talk without raising a hand.

## Non-goals
Detecting speech; a tutor switching a student's mic or camera on.

## Cost if wrong
A silent student gets points when the tutor does not untick them. Open mics can be noisy.

## Left to the builder
The `spoke` column stays in the database, unused.
