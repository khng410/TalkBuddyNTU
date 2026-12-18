# Share a Class Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Share button (copy link, QR code, system share sheet) on the class page, and a shared link that survives Google sign-in.

**Architecture:** The class page sends a signed-out visitor to `/login?next=/meetings/<id>`. The two sign-in forms carry `next` to their server action, which stores it in a 10-minute httpOnly cookie; the auth callback reads, clears and re-checks it, then redirects there. One pure function (`classPath`) is the only judge of what a destination may be. The Share panel is a client component; the QR is drawn in the browser.

**Tech Stack:** Next.js 16.5 App Router (server actions, `cookies()`), React 19, Vitest, new dependency `qrcode` (+ `@types/qrcode`).

**Spec:** `docs/superpowers/specs/2026-12-18-share-class-design.md`

## Global Constraints

- Next.js here has breaking changes: read the relevant page in `node_modules/next/dist/docs/` (cookies, redirect, server actions) before writing code (`AGENTS.md`).
- Only `^/meetings/<uuid>$` may be a sign-in destination; anything else becomes `/`.
- Cookie: httpOnly, `sameSite: 'lax'`, 600 s, `secure` in production.
- Share button: tutor or `mine?.status === 'joined'`, only while the class is `scheduled` or `live` (the page's existing `open`).
- Link is the plain `${origin}/meetings/<id>`; no tokens, no tracking. One new dependency only: `qrcode`.
- Every decision and its reason goes in `docs/decisions.md` (next row number after the last).
- Run only the new test file (`npx vitest run tests/next-path.test.ts`); other test files reset the database.

## Review Focus

- `next=//evil.com`, `next=https://evil.com`, `next=/\evil` → `/` (no open redirect).
- `next=/meetings/<uuid>/room` or `/meetings/not-a-uuid` or an upper-case uuid → `/` for the first two; upper-case uuid is accepted and lower-cased.
- `?next=a&next=b` (array) or no value → `/`; the login page must not crash.
- Stale cookie after a failed or cancelled sign-in must not redirect a later, unrelated sign-in: the callback clears it on every visit.
- The alumni button carries `next` too (a graduate linked account can also be a friend).
- Clipboard unavailable (plain http or old browser): the link stays visible in a read-only field so it can be copied by hand; a cancelled share sheet (`AbortError`) shows no error.

---

### Task 1: Carry the class through sign-in

**Files:**
- Create: `src/lib/next-path.ts`
- Test: `tests/next-path.test.ts`
- Modify: `src/lib/web.ts` (`signedIn`), `src/app/meetings/[id]/page.tsx` (call order only), `src/app/login/page.tsx`, `src/app/login/actions.ts`, `src/app/auth/callback/route.ts`

**Interfaces:**
- Produces: `classPath(value: unknown): string | null` in `src/lib/next-path.ts` (returns the lower-cased path `/meetings/<uuid>` or `null`); `signedIn(next?: string): Promise<User>` (same return as today); cookie name `next` exported as `NEXT_COOKIE = 'next'` from `next-path.ts`.

- [ ] **Step 1: Write the failing test** `tests/next-path.test.ts` (no database), cases:
  - `classPath('/meetings/0b6f6d0e-3c1a-4f5e-9a7b-2d8c1e4f5a6b')` equals itself.
  - upper-case version of that uuid returns the lower-case path.
  - each of `'//evil.com'`, `'https://evil.com'`, `'/\\evil'`, `'/meetings/not-a-uuid'`, `'/meetings/<uuid>/room'`, `'/meetings/<uuid>?x=1'`, `''`, `undefined`, `['a','b']` returns `null`.

- [ ] **Step 2: Run** `npx vitest run tests/next-path.test.ts` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement `classPath` and `NEXT_COOKIE` in `src/lib/next-path.ts`.** One anchored regex on a string input, lower-case the match. No `server-only` import (the login page and the callback both use it).

- [ ] **Step 4: Run the test** — Expected: PASS.

- [ ] **Step 5: Thread `next` through.**
  - `signedIn(next?: string)` in `src/lib/web.ts`: the signed-out branch redirects to `/login?next=${encodeURIComponent(next)}` when `next` is given, else `/login` as now. Error branches are unchanged.
  - In `src/app/meetings/[id]/page.tsx` read `params` before the sign-in check and call `signedIn(\`/meetings/${id}\`)`. A bad `id` is already handled by `getMeeting`/`notFound`; `classPath` re-checks later, so no extra validation here.
  - `src/app/login/page.tsx`: accept `next` in `searchParams`, compute `const next = classPath(raw)` (when it is a string), and render `{next && <input type="hidden" name="next" value={next} />}` inside both forms.
  - `src/app/login/actions.ts`: `signInWithGoogle(formData: FormData)` and `signInAsAlumni(formData: FormData)` pass `classPath(formData.get('next'))` to `toGoogle`; `toGoogle` sets the `NEXT_COOKIE` cookie (options from Global Constraints, `path: '/auth/callback'`) only when the value is not null.
  - `src/app/auth/callback/route.ts`: at the top of `GET`, read the cookie and delete it; on success `redirect(classPath(saved) ?? '/')` instead of `redirect('/')`. Failure paths stay as they are.

- [ ] **Step 6: Verify.** `npx tsc --noEmit` and `npm run lint` pass; `npx vitest run tests/next-path.test.ts` passes. In the dev server, open `/login?next=/meetings/0b6f6d0e-3c1a-4f5e-9a7b-2d8c1e4f5a6b` and `/login?next=//evil.com`: the first page's forms contain the hidden input, the second's do not. (A real Google round trip needs a real account; do it in Task 3.)

- [ ] **Step 7: Commit**

```bash
git add src/lib/next-path.ts tests/next-path.test.ts src/lib/web.ts "src/app/meetings/[id]/page.tsx" src/app/login/page.tsx src/app/login/actions.ts src/app/auth/callback/route.ts
git commit -m "Return to the shared class after sign-in"
```

### Task 2: The Share panel

**Files:**
- Create: `src/app/meetings/[id]/share.tsx`
- Modify: `package.json` / `package-lock.json` (`npm i qrcode`, `npm i -D @types/qrcode`), `src/app/meetings/[id]/page.tsx`, `docs/decisions.md`

**Interfaces:**
- Consumes: the page's `open`, `hosting`, `mine` and `id`.
- Produces: `<Share meetingId={string} topic={string} />` (client component, `'use client'`).

- [ ] **Step 1: Install** the two packages; `git diff package.json` shows only those two lines.

- [ ] **Step 2: Implement `Share` in `share.tsx`.** A button "Share" (use the existing button and icon style from `src/components/ui` and `icons.tsx`) toggling a panel in the same card. The link is `${location.origin}/meetings/${meetingId}`, computed after mount. Panel contents: the link in a read-only input; "Copy link" (`navigator.clipboard.writeText`, label changes to "Copied" for 2 s; if it throws, keep the input selected for manual copy); "Share…" only when `navigator.share` exists (call it with `{ title: topic, url }`, ignore `AbortError`); the QR as SVG from `QRCode.toString(url, { type: 'svg', margin: 1 })` (dynamic import when the panel first opens), with alt text "QR code for this class" (an `aria-label` on its wrapper). Panel and QR must follow light and dark colours (white square behind the QR for scanning).

- [ ] **Step 3: Show it.** In `page.tsx`, inside the `row mt-4` div next to the other buttons: `{open && (hosting || mine?.status === 'joined') && <Share meetingId={id} topic={meeting.topic} />}`.

- [ ] **Step 4: Verify.** `npx tsc --noEmit`, `npm run lint`, `npm run build` pass.

- [ ] **Step 5: Log the decisions** in `docs/decisions.md`: one row covering the Share panel, who sees it, the cookie-based return path and why (Supabase return-address list), the one new dependency, and what was and wasn't checked.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json "src/app/meetings/[id]/share.tsx" "src/app/meetings/[id]/page.tsx" docs/decisions.md
git commit -m "Add a Share panel with link, QR code and share sheet to the class page"
```

### Task 3: Check it in a browser and give the owner a preview

**Files:** none (verification only; keep screenshots in the scratchpad).

- [ ] **Step 1: Start the dev server** (`npm run dev`, started by you, stopped by you at the end) and open a class page as a signed-in booked student on the local test copy; if no local session exists, say so and show the panel as far as it can be reached.
- [ ] **Step 2: Capture screenshots**: the class card with the Share button; the open panel (link, Copy, QR) on desktop and on a 390 px frame; dark mode. Check the button is absent for an ended class and for a user who is not booked.
- [ ] **Step 3: Scan check.** Decode the QR from the screenshot (or `node -e` with the `qrcode` package's own decode-free round trip is not enough: use a QR reader on the image) and confirm it equals the class link.
- [ ] **Step 4: Sign-in return check.** With the signed-out browser, open the class link: the address becomes `/login?next=…`; the cookie is set after pressing the sign-in button (read it in dev tools, without completing a real sign-in unless the owner agrees).
- [ ] **Step 5: Report** to the owner: the screenshots with their full paths, and what was and was not checked (a real Google round trip is the one likely gap).
