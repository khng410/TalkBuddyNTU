# Becoming a tutor

Date: 2026-12-16. Status: approach and design approved by the owner 2026-12-16. Nothing is built.

## Why

"Become a tutor" is one button. The admin sees only a name and email, so has nothing to judge by, and the applicant is never told the result. (The purpose is Claude's reading; the owner did not correct it.)

## Goals

- An applicant says enough for an admin to decide.
- The applicant knows where they stand, and why if declined.

Not goals: showing students a tutor's profile; a test or interview in the app; scoring applications automatically. There is no fixed pass rule: the admin judges from the application.

## Approaches

1. **A form on the current page, one row per applicant, an admin page to decide (chosen).** Reuses the roles, admin checks, email queue and log.
2. Free-text message only. Much less to build, but applications are hard to compare and no proof can be attached.
3. A link to an outside form (for example Google Forms). Nothing to build, but personal data leaves the site and approval stays by hand.

## What people see

**Application page** (`/tutor/apply`)
- What a tutor does, and the points earned per class (from the settings).
- Major or faculty; year 1 to 4, 5 or later, or lecturer.
- One or more languages, each with a level. Same choices as when creating a class.
- Certificate and score (optional), with one photo of it (optional).
- Why they want to tutor (required, up to 1,000 characters).
- A tick box agreeing to the tutor rules, listed on the page.
- After sending: "Waiting for review" and their answers. No editing while waiting.
- Declined: the reason, and the form filled with their old answers to fix and send again. No waiting period.
- Approved tutors see what they see today (including blocked students).

**Admin page** (`/admin/tutors`, link "Tutor applications")
- Waiting applications, oldest first, each in full, with the photo.
- **Approve**, or **Decline** with a required reason (up to 500 characters).
- Same permission as approving today: moderators and owners, never their own application.

**Email:** the applicant gets one on approval (by either page) and one on decline, with the reason.

## Rules

- `profiles.tutor_status` stays as it is (`none`, `pending`, `approved`). Declining sets `none` and keeps the reason.
- Deciding an application that is no longer waiting is refused, so two admins cannot both decide.
- The server checks every field; the page's checks are not enough.
- The photo is re-encoded (which drops its metadata), kept readable (longest side about 1600 px), served only to admins and its owner, and **deleted once the application is decided**.
- Every decision is in the log, with the reason.

## Changes

- Database: table `tutor_applications` (one per person, removed with the account), closed to browsers like the other tables.
- People page: "Approve tutor" and "Remove tutor" stay, for adding someone directly.
- Privacy page: what an application stores, who sees it, and that the photo is deleted after the decision.
- About, FAQ and competition documents: only where they describe how to become a tutor.

## Choices Claude made (change any)

- Current tutors stay approved and do not reapply.
- Someone already waiting with no answers is shown the form; the admin sees "No details yet".
- Claude writes a first version of the tutor rules; the owner should read it.
- The answers are kept after the decision; only the photo is deleted.
- No email to admins when an application arrives.

## Testing

Automated: a missing or too-long field is refused; approve and decline change the status, send the email and delete the photo; a second decision is refused; a student cannot read another's photo or decide. By hand: apply with a photo, decline, apply again, approve.
