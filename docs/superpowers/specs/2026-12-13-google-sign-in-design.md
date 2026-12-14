# Sign in with NTU Google account: design

Changes the sign-in part of `2026-12-12-talkbuddyntu-design.md` and `2026-12-12-stage1-changes-design.md`;
where they differ, this file wins.

## Why

Emailed codes depend on a small sending allowance, shared with cancellation and warning emails, and a class
signing in at once would likely hit the sign-in limits. Names are whatever people type, although the design says
real names are shown. NTU mail runs on Google, so students can use the account they already have.

## What changes

- The login page has one button, "Sign in with NTU Google account", and the line
  "Forgot your password? It's your NTU email password; contact NTU IT."
- The email, code and name steps are removed. TalkBuddyNTU stores no passwords and has no reset screen.
- Only `@ntu.edu.vn` accounts get in. The existing database check stays the thing that enforces it; anything the
  login page or Google request says about the domain is only a convenience.
- Someone who picks another Google account is told to use their `@ntu.edu.vn` one.
- The name comes from the Google account, cannot be edited in TalkBuddyNTU, and is updated at each sign-in.
- Google always asks which account to use.
- Email sign-in is switched off in the online Supabase project. It stays on locally for tests.
- README setup steps are updated: Google sign-in key and redirect addresses in place of the email code settings.
  The email sender for cancellation and warning emails stays.

## Unchanged

Roles, the first-owner step, blocking, deactivation, appeals, sign-out, cancellation and warning emails, and the
log of successful sign-ins. Failed sign-ins are logged only when Google has confirmed who it was: a cancel or a
refusal at Google arrives as an address anyone can type, so it is not logged.

## Not included

Automatic sign-out after inactivity. Any second way to sign in.

## Constraints

- Take the name from data that only Google can set (the Google identity), not from Supabase `user_metadata`,
  which a signed-in user can edit with the public key.
- The Google client secret goes in Supabase's settings and, for local use, an ignored env file. Never in git.

## Approaches

| Approach | Trade-off |
|---|---|
| Keep email codes, fix the limits | Smallest change, but still depends on sending email |
| **Google only (chosen)** | No sign-in emails or passwords to manage; needs every student to have a Google account |
| Google, with codes as backup | Nobody locked out, but two paths, and the backup keeps the email limits |
| Email and password | Adds reset screens and weak passwords |

Google only was chosen by the project owner.

## Check before building

- A real student account can sign in to Google, and its name appears in a usable form.
- NTU's Google administrator does not block sign-in to outside apps.

If either fails, come back to this choice.

## Left to the builder

- How the Google sign-in return address is handled and how tests sign in without Google.
- If Google gives no name, refuse the sign-in with a message to contact NTU IT (proposed).
- Whether the sign-in limits still matter once no codes are sent: confirm from Supabase's documentation, and
  raise or forward the user's address if they do.
