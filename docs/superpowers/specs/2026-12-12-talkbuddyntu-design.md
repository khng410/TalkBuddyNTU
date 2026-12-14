# TalkBuddyNTU: design

Items marked *(proposed)* were filled in by Claude. Please check them.

## Intent

A website where students at Nha Trang University (NTU) practise speaking.
A tutor (a student or lecturer in a foreign-language major) hosts an online meeting room,
students join, and both earn points to spend in their own shop.
The purpose *(proposed reading)* is to get students speaking more often and give both sides a reason to return.

## Goals

- Tutors host rooms and manage them. Students find, join and attend them.
- Points are awarded automatically from recorded attendance.
- A student shop and a tutor shop.
- Tutors are protected from misuse.

## Not in the first version

- Study benefits (extra credit, training points): next phase, needs university approval.
- Real goods: to be considered later.
- Mobile app, recording, payments. *(proposed)*

## Anti-goals

- Points that can be collected without real speaking practice.
- A tutor left without a way to deal with a disruptive student.

## Roles

- **Student:** joins meetings, rates them, uses the student shop.
- **Tutor:** a student or lecturer approved by an admin *(proposed)*; hosts meetings, uses the tutor shop.
- **Admin:** for example someone from the faculty. Approves tutors, reviews reports, suspends accounts,
  manages shop items, point values and prices.

One person can be both student and tutor, with a separate point balance for each. *(proposed)*

## Meetings

1. The tutor creates a meeting: topic, language, level, time, length, seats.
2. Students sign up and join the room in the browser.
3. The room is limited to 4 to 8 people, read as 1 tutor plus 3 to 7 students *(proposed reading)*.
4. The app records when each person joins and leaves, using the video service's server events, not the browser. *(proposed)*

### Tutor controls

- Before: edit details, remove a sign-up, cancel.
- During: mute, remove, lock the room, allow or stop screen sharing, end the meeting.
- After: see who attended and for how long.

### Tutor protection

- Sign-up with an NTU university email only, confirmed by a link or code sent to it. Real names are shown.
  The address must end in `@ntu.edu.vn`, for students and lecturers alike.
- A removed student cannot rejoin. A tutor can block a student from future meetings.
- A tutor can report a student with a short reason.
- Ratings are visible only to the tutor and admins and never change points.
- No recording.
- Low turnout does not count against the tutor.

## Points

- A meeting is scheduled for 30 to 60 minutes.
- It counts if it lasts at least 30 minutes with the tutor present and at least 3 students stay. The room closes at 60 minutes. *(proposed reading)*
- A student "stays" by being present for at least 75% of the meeting. *(proposed)*
- Fixed points, starting at 10 per student and 20 per tutor, adjustable by an admin. *(proposed)*
- Points are earned for at most 2 meetings per person per day per role. *(proposed)*
- Every point earned or spent is a permanent ledger entry; a balance is the sum of the entries.
  Mistakes are corrected with a new entry. This is the history to show the university later.

## Shops

First version: in-app items only (avatars, profile frames, badges, priority booking).
Admins add items and set prices. Items carry a type so study benefits and real goods can be added later.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **A. Website with built-in video room (chosen)** | Attendance recorded automatically; free video allowance has a monthly limit |
| B. Website plus Google Meet or Zoom | Quicker, but attendance is confirmed by hand and points are easier to fake |
| C. Mobile app | Better reminders, more work, install needed |

A was chosen because points will later back study benefits, so attendance has to be trustworthy.

## Constraints

- The repository is new; there is no existing code.
- Video should stay within a free allowance at the start. *(proposed)*

## Left to the builder

- Framework, database, hosting and video service. The video service must support server-side
  join and leave events and host controls (mute, remove, lock).
- Page layout and visual style. Interface in English at first. *(proposed)*
