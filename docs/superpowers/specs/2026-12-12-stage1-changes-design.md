# TalkBuddyNTU: second round of changes

Adds to `2026-12-12-talkbuddyntu-design.md`; where they differ, this file wins.
Items marked *(proposed)* were filled in by Claude. Please check them.

Build order: **Stage 1** is everything except ranking. **Stage 2** is ranking.

## Why

After seeing the first build: give tutors control of the room, make silent attendance earn nothing,
deal with late and missing people fairly, leave something to study after class, and let several
lecturers run the site with every action traceable.

## Room

- Students join with camera on and mic off.
- A student raises a hand to speak; the tutor allows or declines, and can turn a mic or camera off at any time.
- The tutor cannot switch a student's mic or camera on. Students can turn their own camera off. *(proposed)*

## Time, lateness and cancelling

- Time runs from the scheduled start. The room closes 60 minutes after it.
- Tutor not joined 15 minutes after the start: the class is cancelled automatically and the tutor gets a flag.
- Emergency: the tutor sends a short form with a reason at least 12 hours before. The class is cancelled, no flag.
- Inside 12 hours the tutor can still cancel, with a flag. *(proposed)*
- Poor turnout: if fewer than 70% of confirmed students have joined at minute 15, the tutor may cancel without a flag
  and may flag those who did not arrive by then.
- A cancelled class pays nobody. Booked students get an email.

## Flags

- Counted per calendar month, Vietnam time.
- Tutor with 3: no tutor shop for 30 days (no buying, no priority or other privileges).
- Student with 3: no student shop for 30 days. *(proposed)*
- An admin can remove a flag, which also lifts a penalty it caused. *(proposed)*

## Who took part

- At the end the tutor ticks who took part; students the tutor allowed to speak are already ticked.
- A student earns points only if ticked and present for 75%. The tutor earns as before (3 students present for 75%).
- If the tutor does not confirm within 24 hours, the pre-ticked list is used. *(proposed)*

## Booking

- Book, then confirm within 10 minutes. The seat is held meanwhile; after that it is free again.
- Each step is one short transaction locking only that meeting. The 10 minutes is a stored expiry time, not a lock.
- One unconfirmed hold per student at a time.
- Only confirmed students count for turnout and may join.

## Memo

- Built from what the app knows: topic, date, attendance, who spoke, class chat, and the tutor's notes
  (useful words, common mistakes, what to practise next; all optional).
- Students who took part can read it and add private notes. "My meetings" lists and searches them.
- Text only. No recording.
- Later, for a subscription version (not designed yet): a memo written from the speech itself.

## Accounts and authorization

- `is_active`: 1 active, 0 deactivated. A person deactivates their own account and reactivates by signing in.
  Deactivated accounts cannot book, host or earn; their bookings and classes are cancelled; points are kept.
  The 12-hour flag rule applies to a deactivating tutor.
- Suspension stays separate, so deactivating and signing in again cannot undo it.
- **Owner:** appoints moderators and owners, changes point values and prices, plus everything a moderator does.
- **Moderator:** approves tutors, handles reports and flags, cancels classes, suspends students and tutors.
- Nobody approves their own tutor application. Moderators cannot act on owners. *(proposed)*
- The first owner is set by hand in the database. The last owner cannot be removed. *(proposed)*

## Logs

- One append-only log: who, what, on whom or what, when, old and new value, reason.
- Covers admin actions, tutor controls, bookings, cancellations, flags, participation ticks, points and rank changes,
  account status changes, and failed automatic jobs.
- Owners see all of it; moderators see all but owner actions. Searchable by person, class and date. *(proposed)*
- It never contains sign-in codes, tokens, keys or message contents.

## Secrets

No secret or token goes to GitHub or anywhere else without the owner's permission.
Real values live only in ignored env files and the host's secret store.
A check before each commit refuses files that contain them. *(proposed)*

## Database

- Indexes for lookups by student and tutor.
- Multi-step changes (blocking, removing approval, deactivating, cancelling) happen in one transaction.
- Regular backups before real students join. Erasing personal details is not needed.

## Ranking (stage 2)

- Bronze, Silver, Gold, Diamond, Platinum, each level 1 to 5.
- One level for every 5 counted meetings with an average rating of 4 stars or more.
- Each tier adds 2 points per meeting (Bronze 20, Platinum 28) and unlocks its own shop items.
- 3 flags also drops the tutor one tier for 14 days; a Bronze tutor drops to Bronze 1.

## Choices considered

| Question | Options | Picked |
|---|---|---|
| Silent students | Tutor confirms; or points for anyone allowed to speak | Tutor confirms |
| Memo | From app data; AI tidies notes; AI listens | App data now; listening in a subscription version |
| Penalty | No tutor shop; no hosting; points removed | No tutor shop |

## Left to the builder

Screen layouts, email wording and sending service (free plan), how class chat is saved, table design.
