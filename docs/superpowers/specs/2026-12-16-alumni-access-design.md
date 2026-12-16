# Alumni access

Date: 2026-12-16. Status: approved by the owner 2026-12-16. To be built with a separate helper per task. Plan: `docs/superpowers/plans/2026-12-16-alumni-access.md`. Nothing is built.

## Why

Sign-in needs an `@ntu.edu.vn` Google account, and NTU closes it after the student leaves. Points, items and history then become unreachable. The owner wants graduates to keep using the whole site.

## Goals

- A student can link one personal Google account while the NTU account still works.
- After that, signing in with it opens the same account, with everything in it.
- Graduates book and attend classes, earn and spend points, and host if they are an approved tutor. Daily limits, warnings and blocks apply as before.
- Graduates show a small "Alumni" tag.

Not goals: letting in anyone who never had an NTU account; helping people whose NTU account is already closed; a graduation date.

## Approaches

1. **Link a personal Google account (chosen).** Reuses the sign-in we have; one account, nothing to move. Only works if linked in time.
2. Personal email with a one-time code. Any email works, but it is more sign-in to build and protect.
3. An admin moves the account on request. Little to build, but identity must be checked by hand.

## What people see

- **Profile page:** a "Keep my account after graduation" card. Button: "Link a personal Google account". Once linked it shows that address and a "Remove" button.
- **Classes page** (where a signed-in person lands): one line reminding a person who has not linked, leading to that card.
- **Sign-in page:** the NTU button stays as it is. Below it, a smaller one: "Graduated? Sign in with your linked personal account" (the same Google sign-in, without narrowing the list to NTU addresses).
- **Alumni tag:** next to the name in class lists and on the profile card.

## Rules

- Only a person signed in can link, and only one personal account. An `@ntu.edu.vn` address cannot be the linked one.
- A sign-in is accepted only if the account already has an NTU identity. A Gmail that was never linked is refused, as today. The database rule on account email stays.
- The name is always taken from the NTU identity, never from the personal one.
- "Alumni" means the latest sign-in used the personal account. Signing in with NTU again removes the tag. Linking alone does not set it.
- Emails go to the NTU address and, once linked, to the personal one too.
- The server enforces these rules. With linking switched on, a signed-in person could call the sign-in service directly, so hiding buttons is not enough.

## Changes

- Database: `profiles.personal_email` and `profiles.alumni`.
- Sign-in callback: choose the NTU identity for the name; set `alumni` from the identity used.
- Mail: second recipient.
- Privacy page: say we store the personal address, and why. About, FAQ and competition documents: "NTU students and alumni".
- Settings: turn on manual identity linking, locally and on the live project.

## Check before building

1. Supabase accepts a second Google identity on one account.
2. It records which identity was used for each sign-in. Checked 2026-12-16: `identities[].updated_at` does; `last_sign_in_at` does not.
3. The Google consent screen is "External" and published, or a Gmail cannot sign in at all.

If 1 fails, come back and choose again. If 2 fails, the callback needs another way to know which account was used.

## Testing

Automated: an unlinked Gmail is refused; the name stays the NTU one; the tag follows the account used; mail reaches both addresses. By hand, with two real Google accounts: link, sign out, sign in with the personal one, remove it, confirm it is refused.

## Accepted risks

- Someone can link another person's Gmail and so let an outsider into their own account. The account's owner stays responsible, and blocks still apply.
- A person who never signs in with the personal account is not tagged, even after graduating, while an old session stays open.

## Timing

Proposed: build after the submission on 2026-12-18.
