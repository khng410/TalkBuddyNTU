# Alumni Access Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A student can link one personal Google account and keep using the same TalkBuddyNTU account after NTU closes theirs.

**Architecture:** Supabase manual identity linking. Both callbacks read the account's Google identities through one function and keep two columns on `profiles` (`personal_email`, `alumni`) that the rest of the app reads.

**Tech Stack:** Next.js (read `node_modules/next/dist/docs/` first), Supabase Auth + Postgres, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-alumni-access-design.md`

## Global Constraints

- Start after the competition submission of 2026-12-18.
- The main identity is the Google identity whose email equals the account's `@ntu.edu.vn` email. The name comes only from it.
- One personal account: the earliest linked non-NTU Google identity. Every other identity is refused at sign-in.
- The database trigger `require_ntu_email` stays unchanged.
- No new dependency.
- `npm test` erases the local database. Local start needs `supabase/.temp/rest-version` moved aside, then restored.
- Never push without the owner's word: `main` publishes the site. Changing live Supabase or Google settings is the owner's step.

## Review Focus

- A person signed in with the personal account presses "Remove": refused, or they lock themselves out. (Task 3)
- The chosen Gmail is already linked to another TalkBuddyNTU account: a message on the profile page, not an error page. (Task 3)
- The person cancels Google while linking: back on the profile page, still signed in. (Task 3)
- A second account is linked by calling Supabase directly: it cannot sign in here. (Task 2)
- A graduate whose NTU mailbox bounces: the notice still reaches the personal address and is marked sent. (Task 4)

---

### Task 1: Prove Supabase does what the design needs (throwaway, needs the owner)

**Files:** Modify `supabase/config.jsonc` (keep): `"enable_manual_linking": true`; add `http://127.0.0.1:3000/auth/linked` and `http://localhost:3000/auth/linked` to `additional_redirect_urls`. A temporary route `src/app/spike/route.ts` (delete after).

- [ ] Set up local Google sign-in as in `README.md` ("Google sign-in") and restart Supabase.
- [ ] The temporary route calls `linkIdentity` (`?link=1`) or prints `(await auth.getUser()).data.user`.
- [ ] The owner signs in with NTU, links a Gmail, signs out, signs in with the Gmail (the callback will refuse or accept it; read `auth.identities` with SQL), then signs in with NTU again.
- [ ] Expected: two `google` rows for one user id; `auth.users.email` still the NTU one; `last_sign_in_at` moves only on the identity used; the NTU row's `identity_data` name is unchanged.
- [ ] If any of these fails, stop and take it back to the owner. Otherwise delete the route and commit `config.jsonc`.

### Task 2: Columns and the sign-in rules

**Files:**
- Create: `supabase/migrations/0024_alumni.sql`, `src/lib/accounts.ts`
- Modify: `src/app/auth/callback/route.ts`
- Test: `tests/google.test.ts`

**Interfaces — produces:**
- `profiles.personal_email text` (null), `profiles.alumni boolean not null default false`
- `accountsOf(user: User): { main?: UserIdentity; personal?: UserIdentity; used?: UserIdentity }` (`User`, `UserIdentity` from `@supabase/supabase-js`; only `provider === 'google'`; `used` has the newest `updated_at`; `last_sign_in_at` does not move on later sign-ins, found in Task 1; emails compared in lower case)

- [ ] In `tests/google.test.ts`, give the `google` helper's user an `email` and its identity the same email in `identity_data`. Add a helper `both(user, used: 'main' | 'personal')` with a second identity (`lan@gmail.com`, name `Someone Else`, later `created_at`) and `updated_at` newer on the one used. Tests:
  - `a linked personal account signs in: NTU name, alumni, address kept`: `full_name` is the NTU name, `alumni` true, `personal_email` `lan@gmail.com`.
  - `signing in with NTU again removes the tag`: `alumni` false, `personal_email` kept.
  - `a second personal account is refused`: redirect to `/login?error=` with `This account is not linked to TalkBuddyNTU`, `signOut` called, `login.failed` logged.
  - `removing the link clears the address`: one identity only, `personal_email` null.
- [ ] Run `npx vitest run tests/google.test.ts`. Expected: the new tests FAIL.
- [ ] Write the migration and `accountsOf`. In the callback: no `main` → `WRONG_ACCOUNT`; `used` neither `main` nor `personal` → the message above; name from `main`; update `full_name`, `personal_email`, `alumni: used === personal`.
- [ ] `npx supabase migration up`, rerun. Expected: PASS.
- [ ] Commit: `Accept a linked personal Google account at sign-in`.

### Task 3: Linking, removing, and the alumni sign-in button

**Files:**
- Create: `src/app/auth/linked/route.ts`, `src/app/profile/link-card.tsx`
- Modify: `src/app/login/actions.ts`, `src/app/login/page.tsx`, `src/app/profile/page.tsx`, `src/app/profile/view.tsx`, `src/lib/auth.ts`, `src/app/meetings/page.tsx`
- Test: `tests/google.test.ts`

**Interfaces:**
- Consumes: `accountsOf`, the two columns.
- Produces: `Profile.personalEmail: string | null`, `Profile.alumni: boolean` (also in `createUser` in `tests/helpers.ts`); `signInAsAlumni()`; in `src/lib/accounts.ts`: `linkPersonal(origin: string): Promise<string>` (the Google address to go to) and `unlinkPersonal(userId: string): Promise<void>`.

- [ ] Tests:
  - `the alumni button does not narrow Google to NTU`: `signInWithOAuth` called with `queryParams: { prompt: 'select_account' }` and `/auth/callback`.
  - `linking saves the address and does not tag`: `/auth/linked` with a code redirects to `/profile`; `personal_email` set, `alumni` false.
  - `a failed or cancelled link returns to the profile`: `?error=server_error` and `?error=access_denied` redirect to `/profile?error=…` (`That account could not be linked` / `Linking was cancelled`), `signOut` not called.
  - `only one personal account`: `linkPersonal` with one already linked rejects with `Remove the linked account first`.
  - `an alumnus cannot remove the account they signed in with`: rejects with `Sign in with your NTU account to remove this`.
- [ ] Run. Expected: FAIL.
- [ ] Implement. `linkPersonal` uses `auth.linkIdentity({ provider: 'google', options: { redirectTo: origin + '/auth/linked', queryParams: { prompt: 'select_account' } } })`. `/auth/linked` exchanges the code, stores `accountsOf(user).personal`'s email, and logs `account.link`. If what was linked is an `@ntu.edu.vn` address, unlink it and answer `Link a personal account, not an NTU one`. `unlinkPersonal` uses `auth.unlinkIdentity`, clears both columns, logs `account.unlink`.
- [ ] UI copy: card title `Keep my account after graduation`; button `Link a personal Google account`; linked state shows the address and `Remove`. Login, under the NTU button: `Graduated? Sign in with your linked personal account`. Classes page, only when `personalEmail` is null: `Graduating one day? Link a personal account to keep your points and items.` linking to `/profile`.
- [ ] Run. Expected: PASS. Commit: `Let a student link a personal Google account`.

### Task 4: Alumni tag, mail to both addresses, and the words

**Files:**
- Modify: `src/lib/shop.ts`, `src/app/name.tsx`, `src/components/profile-card.tsx`, `src/lib/mail.ts`, `src/app/privacy/page.tsx`, `src/components/home.tsx`, `docs/nop-bai/mo-ta-san-pham.md`
- Test: `tests/shop.test.ts`, `tests/cancel.test.ts`

**Interfaces — produces:** `Look.alumni?: boolean`, set by `looksFor` from `profiles.alumni`, so `Name` and `ProfileCard` show an `Alumni` chip wherever they already show a look.

- [ ] Tests:
  - `an alumnus carries the tag, others do not` (`shop.test.ts`): set the column by SQL; `looksFor` gives `{ alumni: true }` for one and `undefined` for the other.
  - `a linked person gets mail at both addresses, and one success is enough` (`cancel.test.ts`, stubbed `fetch`): two requests; the NTU one answers 500; `emails.sent_at` is set and nothing logs `email.failed`.
- [ ] Run. Expected: FAIL.
- [ ] Implement. `sendPendingMail` reads `email, personal_email` and sends one message to each; sent if any succeeds. Resend's free daily limit is 100, and linked people now count twice.
- [ ] Words. Privacy, "What we store": `A personal Google address, if you link one to keep your account after graduation. We use it to sign you in and to send notices.` Set the date. `home.tsx` about: `only NTU students and alumni can sign in` / `chỉ sinh viên và cựu sinh viên NTU mới đăng nhập được`. Say the same in the product description.
- [ ] `npm test && npx tsc --noEmit && npm run lint && npm run build`. Expected: all pass. Commit: `Show alumni, mail both addresses, and say so`.

### Task 5: Try it for real and publish (needs the owner)

- [ ] Local, two real Google accounts: link, sign out, sign in with the Gmail, sign in with NTU, remove, confirm the Gmail is refused. Also try linking a Gmail already used by another account.
- [ ] With the owner's word, live, in this order (pushing publishes the site; the new code without migration 0024 breaks every sign-in):
  1. No live class; run `~/TalkBuddyNTU-backups/backup.sh`; `npx supabase db push --remote` (needs `--yes` from an agent) for migration 0024; check `migration list`.
  2. Owner: enable manual linking in Supabase.
  3. Owner: add `https://talkbuddyntu.com/auth/linked` to the redirect URLs.
  4. Owner: confirm the Google consent screen is "External" and published.
  5. Only then merge and push the code: `git push origin HEAD:main HEAD:feature-branch`.
- [ ] By hand on the live site: a repeat sign-in, one link, one remove, and that the "Alumni" tag follows the account used.
- [ ] Add the outcome to `docs/decisions.md`.
