# Class requests: design

Date: 2026-12-23. Status: **approved by the owner**, built on branch `class-requests`. Decisions 329-341.

## Why
Only tutors can create classes. A student who finds nothing suitable has nothing to do, and a tutor has to guess what will fill. A request says what students want and when, gathers others, and gives a tutor a class that already has students.

## What it does
- **Requests** beside "Open classes": language, level, topic, one exact time and, if wanted, a tutor. Others tap "Me too".
- Any approved tutor can host a request until 12 hours before. The class is made and everyone waiting is booked and emailed.
- Each request has its own link to share. Once hosted, the link leads to the class.

## Rules
- The start is 24 hours to 30 days away; at most 7 people; at most 2 open requests asked by one person.
- Nobody is in two requests, or a request and a class, at overlapping times (a request counts as 60 minutes).
- The tutor sets the description, length and seats (at least one for everyone waiting). Topic, language, level and time stay, also when editing.
- A tutor cannot host a request while they have another class at that time.
- Left out at hosting, with an email: someone booked elsewhere at that time, a closed account, someone this tutor blocked.
- Priority booking covers only the seats left over.
- A flag, only for seats that came from a request: given up less than 6 hours before the start, or never in the room of a class the tutor taught for at least 15 minutes. None when the class is cancelled (a late-release flag is taken back), the tutor removed the student, the room was locked when they came, or the video server cannot be asked who was there.
- One person can name a tutor 3 times a day, as each is an email.
- A seat held in another class cannot be confirmed beside a requested class at the same time.
- Pages show how many are waiting, never who. Admins see who asked and can remove a request.
- A request nobody took leaves the board; those in it see it for 7 days.

## Approaches
1. **Shared board, a tutor may be named (chosen by the owner).** Reaches 3 students, and any tutor can answer.
2. Shared board only. One field less, but no way to ask for a tutor you like.
3. A request to one tutor. One student cannot fill a class, and that tutor may never answer.

## Where it lives
Migration `0041_class_requests.sql` holds the rules; `src/lib/requests.ts`, `src/lib/request-rules.ts`, `src/app/meetings/requests/`, `src/components/shoal.tsx`.

## Left out
Chat on a request, tutors suggesting another time, points for asking, an email to every tutor.
