# NTU Google Sign-In Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace emailed codes with "Sign in with NTU Google account", taking each person's name from Google.

**Architecture:** A server action asks Supabase for the Google address and redirects there. A new route, `/auth/callback`, exchanges the returned code for the session cookie, copies the name from the Google identity to the profile and logs the result. The existing database trigger keeps non-NTU addresses out.

**Tech Stack:** Next.js 16.5.1 App Router, `@supabase/ssr` 0.12 (PKCE), Vitest against local Supabase. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-13-google-sign-in-design.md`

## Global Constraints

- Only `@ntu.edu.vn` accounts get in, enforced by the existing trigger `require_ntu_email`. Do not weaken it. `hd` is only a hint.
- The name comes from the Google identity (`user.identities[].identity_data`), never from `user_metadata`, which a user can edit.
- Login button: `Sign in with NTU Google account`.
- Login line: `Forgot your password? It's your NTU email password; contact NTU IT.`
- The Google client secret lives in Supabase settings and ignored env files. Never in git, never in chat.
- Email sign-in is off online and stays on locally for tests.
- Sign-ins, successful and failed, stay logged. No codes, tokens or provider error text in the log.
- Per `AGENTS.md`, read `node_modules/next/dist/docs/app/api-reference/file-conventions/route.md` before writing the route.
- `npm test` erases the local database. Never point `.env.local` at the real one.
- Do not push: `feature-branch` is open pull request #1.

## Review Focus

- A Gmail or other non-NTU account is picked: a message to use the NTU account, no account created. (Task 3, by hand)
- The callback address is refreshed or revisited: an already signed-in person stays signed in. (Task 1, test)
- Sign-in starts on an address Supabase does not allow (a Vercel preview): it fails to the login page, not a blank one. (Task 3, by hand)
- A class signs in at once from one server and one Wi-Fi: nobody is refused. (Task 3, limit setting and trial)
- Google's name has a student number or odd word order: shown as Google has it; confirm that is acceptable. (Task 0)

---

### Task 0: Check that Google sign-in is possible (project owner, no code)

- [ ] Sign in at google.com with a real student's `@ntu.edu.vn` account, and note how the name appears.
- [ ] In Google Cloud Console, create an OAuth client of type "Web application", consent screen "External", scopes `openid`, `email`, `profile`. Add the redirect URI `http://127.0.0.1:54321/auth/v1/callback`. Publish the consent screen, or only listed test users can sign in.
- [ ] Put the two values in `.env.local`:

```
SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=
SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=
```

**Stop** if the student account cannot sign in to Google or NTU blocks the app; go back to the design.
Tasks 1 and 2 do not need the OAuth client; Task 3 does.

---

### Task 1: The callback route

**Files:**
- Create: `src/app/auth/callback/route.ts`
- Test: `tests/google.test.ts`

**Interfaces:**
- Consumes: `supabaseSession()` (`@/lib/session`), `db()` (`@/lib/db`), `log()` (`@/lib/audit`).
- Produces: `GET(request: Request): Promise<never>`; it always ends in `redirect()`.

- [ ] **Step 1: Write the failing tests**

```ts
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { GET } from '@/app/auth/callback/route';
import { supabaseSession } from '@/lib/session';
import { createUser, resetDb, sql } from './helpers';

vi.mock('@/lib/session', () => ({ currentUserId: vi.fn(), supabaseSession: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

const exchange = vi.fn();
const signOut = vi.fn(async () => ({ error: null }));
const visit = (query: string) => GET(new Request(`http://127.0.0.1:3000/auth/callback?${query}`));
const to = (message: string) => `redirect /login?error=${encodeURIComponent(message)}`;
const google = (id: string, data: Record<string, string>) =>
  exchange.mockResolvedValueOnce({
    error: null,
    data: { user: { id, user_metadata: { full_name: 'Typed By User' }, identities: [{ provider: 'google', identity_data: data }] } },
  });
const nameOf = async (id: string) => (await sql('select full_name from profiles where id = $1', [id]))[0].full_name;
const logins = () => sql(`select action, actor_id, reason from audit where action like 'login.%' order by id`);

describe('Google callback', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    vi.clearAllMocks();
    exchange.mockReset();
    await sql('truncate public.audit');
    vi.mocked(supabaseSession).mockResolvedValue({ auth: { exchangeCodeForSession: exchange, signOut } } as never);
  });

  test("takes Google's name at every sign-in, not the editable one", async () => {
    const user = await createUser({ fullName: '' });
    for (const name of ['Nguyen Van A', '  Nguyễn  Văn A ']) {
      google(user.id, { full_name: name });
      await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    }
    expect(await nameOf(user.id)).toBe('Nguyễn Văn A');
    expect((await logins()).map((r) => [r.action, r.actor_id])).toEqual([['login.ok', user.id], ['login.ok', user.id]]);
  });

  test('uses `name` when there is no `full_name`, and cuts it at 80 characters', async () => {
    const user = await createUser();
    google(user.id, { name: 'a'.repeat(200) });
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await nameOf(user.id)).toBe('a'.repeat(80));
  });

  test('no name from Google: signed out, old name kept', async () => {
    const user = await createUser({ fullName: 'Lan Tran' });
    google(user.id, { full_name: '   ' });
    await expect(visit('code=abc')).rejects.toThrow(to('Your NTU Google account has no name. Contact NTU IT.'));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await nameOf(user.id)).toBe('Lan Tran');
  });

  test('a session without a Google identity is refused', async () => {
    const user = await createUser();
    exchange.mockResolvedValueOnce({ error: null, data: { user: { id: user.id, identities: [{ provider: 'email' }] } } });
    await expect(visit('code=abc')).rejects.toThrow(to('Use your @ntu.edu.vn Google account'));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  test.each([
    ['error=access_denied', 'Sign-in was cancelled'],
    ['error=server_error&error_description=%3Dsecret', 'Use your @ntu.edu.vn Google account'],
  ])('%s', async (query, message) => {
    await expect(visit(query)).rejects.toThrow(to(message));
    expect(await logins()).toEqual([{ action: 'login.failed', actor_id: null, reason: message }]);
    expect(exchange).not.toHaveBeenCalled();
  });

  test('a used code does not sign anyone out', async () => {
    exchange.mockResolvedValueOnce({ error: { message: 'used' }, data: { user: null } });
    await expect(visit('code=abc')).rejects.toThrow(to('Sign-in did not finish. Try again.'));
    expect(signOut).not.toHaveBeenCalled();
  });

  test('a bare visit logs nothing', async () => {
    await expect(visit('')).rejects.toThrow(/^redirect \/login$/);
    expect(await logins()).toEqual([]);
  });
});
```

- [ ] **Step 2:** `npx supabase start && npx vitest run tests/google.test.ts`. Expected: FAIL, cannot resolve `@/app/auth/callback/route`.

- [ ] **Step 3: Implement the route**

- `error` present: `access_denied` gives `Sign-in was cancelled`, anything else `Use your @ntu.edu.vn Google account`.
- Neither `code` nor `error`: redirect to `/login`.
- Exchange fails: `Sign-in did not finish. Try again.`
- Name: the `google` identity's `full_name`, else `name`; collapse whitespace, trim, `slice(0, 80)`. Write it with `db()` to `profiles.full_name`; throw on a database error.
- Each refusal logs `login.failed` with the shown message as `reason`; after a successful exchange it also passes `subjectId` and calls `signOut({ scope: 'local' })`.
- Success logs `login.ok` with `actorId` and `subjectId`, then `redirect('/')`.

- [ ] **Step 4:** `npx vitest run tests/google.test.ts`. Expected: PASS.
- [ ] **Step 5:** `git add src/app/auth tests/google.test.ts && git commit -m "Add the Google sign-in callback"`

---

### Task 2: Switch the login page to Google

**Files:**
- Modify: `src/app/login/actions.ts`, `src/app/login/page.tsx`, `src/lib/web.ts`
- Modify: `tests/google.test.ts`, `tests/logs.test.ts`

**Interfaces:**
- Consumes: the `/auth/callback` route from Task 1.
- Produces: `signInWithGoogle(): Promise<never>`; `signOut` unchanged; `sendCode`, `verifyCode`, `saveName` deleted.

- [ ] **Step 1: Write the failing tests** in `tests/google.test.ts`; add the `next/headers` mock at the top.

```ts
import { signInWithGoogle } from '@/app/login/actions';
import { currentUserId } from '@/lib/session';
import { signedIn } from '@/lib/web';

vi.mock('next/headers', () => ({ headers: async () => new Headers({ origin: 'http://127.0.0.1:3000' }) }));

test('sends the person to Google and back to this site', async () => {
  const signInWithOAuth = vi.fn(async () => ({ error: null, data: { url: 'https://accounts.google.test/x' } }));
  vi.mocked(supabaseSession).mockResolvedValue({ auth: { signInWithOAuth } } as never);
  await expect(signInWithGoogle()).rejects.toThrow('redirect https://accounts.google.test/x');
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'http://127.0.0.1:3000/auth/callback', queryParams: { prompt: 'select_account', hd: 'ntu.edu.vn' } },
  });
});

test('an account with no name is sent to sign in with Google', async () => {
  const user = await createUser({ fullName: '' });
  vi.mocked(currentUserId).mockResolvedValue(user.id);
  await expect(signedIn()).rejects.toThrow(to('Sign in with your NTU Google account'));
});
```

In `tests/logs.test.ts`, delete the test `successful and failed sign-ins, without the code` and the `verifyCode` import; `tests/google.test.ts` now covers sign-in logging.

- [ ] **Step 2:** `npx vitest run tests/google.test.ts`. Expected: the two new tests FAIL.

- [ ] **Step 3: Implement**

- `signInWithGoogle`: take `origin` from `(await headers()).get('origin')`; call `signInWithOAuth` as asserted; on success `redirect(data.url)`; on error redirect to `/login?error=` with `Could not reach Google. Try again.` Do not use `act()`, the destination is only known after the call.
- `page.tsx`: heading `Sign in`, the `error` alert, one `<form action={signInWithGoogle}>` with the button, and the forgot-password line. `searchParams` keeps only `error`.
- `web.ts`: replace the `step=name` redirect with `/login?error=` and `Sign in with your NTU Google account`; fix the doc comment.

- [ ] **Step 4:** `npm test && npm run lint && npx tsc --noEmit && npm run build`. Expected: all pass.
- [ ] **Step 5:** `git add src tests && git commit -m "Sign in with the NTU Google account instead of emailed codes"`

---

### Task 3: Settings, instructions and a real sign-in

**Files:**
- Modify: `supabase/config.jsonc`, `.env.example`, `.githooks/pre-commit`, `README.md`
- Delete: `supabase/templates/confirmation.html`, `supabase/templates/magic_link.html`

- [ ] **Step 1: Local settings.** In `config.jsonc` under `auth`: add `external.google` with `"enabled": true`, `"client_id": "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"`, `"secret": "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"`, `"skip_nonce_check": true`; add `http://127.0.0.1:3000/auth/callback` and `http://localhost:3000/auth/callback` to `additional_redirect_urls`; remove the two `template` entries. Delete the two template files. Add the two variable names to `.env.example`.
- [ ] **Step 2:** In `.githooks/pre-commit`, add to `PATTERNS`: `'Google client secret': /GOCSPX-[\w-]{20,}/`.
- [ ] **Step 3:** `npx supabase stop && npx supabase start && npm test`. Expected: starts and passes, both with the Google variables set and unset. If the CLI does not read them from `.env.local`, run it after `set -a; . ./.env.local; set +a` and write that into the README.
- [ ] **Step 4: README.** "Run it on your computer": the Google client from Task 0. "Put it online", replacing the email-code settings:
  - Google Cloud: add redirect URI `https://YOUR-PROJECT.supabase.co/auth/v1/callback`; publish the consent screen.
  - Supabase, Providers: Google **on** with the ID and secret; Email **off**.
  - Supabase, URL configuration: Site URL `https://YOUR-SITE`, redirect URL `https://YOUR-SITE/auth/callback`.
  - Supabase, Rate limits: raise "Token endpoint requests" from 150 per 5 minutes; every sign-in comes from the server's address.
  - Remove the SMTP and email-template bullets. Keep the Resend section for cancellation and warning emails.
  - "First admin" is unchanged.
- [ ] **Step 5: By hand, in a browser** (`npm run dev`):
  - NTU account: lands on Meetings with the Google name in the header.
  - Gmail account: login page says `Use your @ntu.edu.vn Google account`; Supabase Studio shows no new user.
  - Press Cancel at Google: `Sign-in was cancelled`.
  - Sign out, sign in again: Google asks which account.
  - Remove the `127.0.0.1` callback from the allow list, restart, try: ends on the login page or a clear error. Restore it.
- [ ] **Step 6:** `git add supabase .env.example .githooks README.md && git commit -m "Set up and document Google sign-in"`

**Before real classes use it (owner, online):** have a class-sized group sign in and browse at the same time on campus Wi-Fi. Supabase's rate-limit page also lists `/auth/v1/user`, which the site calls on every page view, under a 30 per 5 minutes per address limit; whether that covers these reads is not clear from the page. If people are refused, forward each user's address (`Sb-Forwarded-For`) or check the session locally (`getClaims`).
