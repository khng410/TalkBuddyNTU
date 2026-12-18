# Share a class (link and QR code): short design

Date: 2026-12-18. Size: small change. Status: awaiting owner approval.

## Intent and why
A student wants to bring an NTU friend to a class. Today the class page has a stable address (`/meetings/<id>`) but no way to hand it over, and a signed-out visitor who opens it is sent to sign-in and then to the home page, so the class is lost.

## Goals
- A **Share** button on the class page, for the tutor and for students who hold a booked seat, while the class is `scheduled` or `live`.
- It opens a small panel: **Copy link**, a **QR code**, and (where the browser has it) the system share sheet.
- A friend who opens the link signed out signs in and **lands on that class page**.

## Non-goals / anti-goals
- Sharing does not reserve a seat or skip any rule: the friend still books, and non-NTU accounts are still refused.
- No share button on ended or cancelled classes; none for people who are not in the class (held-only or not booked).
- No invite tokens, tracking, expiry or "who shared" record. The link is the plain class address.
- It must not become an open redirect: only a class path may be a sign-in destination.

## Approaches
- **A. Remember the class through sign-in (chosen by the owner).** `/login?next=/meetings/<id>`, the login action stores `next` in a short cookie, the callback reads it, clears it, checks it and redirects there.
- B. Leave sign-in alone (friend lands on home and taps the link again): rejected, feels broken.
- C. End sign-in on the class list: rejected, loses "this exact class".

Why a cookie and not `?next=` on Google's return address: Supabase only accepts return addresses on its allowed list, and an address with extra parts may be refused.

## Design
- **Class page** (`src/app/meetings/[id]/page.tsx`): a signed-out visitor is sent to `/login?next=/meetings/<id>` instead of plain `/login` (done in `signedIn()` in `src/lib/web.ts`, which needs the path; see builder notes). A new client component `share.tsx` is shown when `open && (hosting || mine?.status === 'joined')`.
- **Share panel:** link = `${location.origin}/meetings/<id>`; copy via `navigator.clipboard`; the share sheet button only if `navigator.share` exists; QR drawn as SVG in the browser when the panel opens, using the `qrcode` package (the one new dependency).
- **Login** (`src/app/login/page.tsx`, `actions.ts`): the page passes `next` to both Google forms; `toGoogle` saves it in an httpOnly, `sameSite=lax`, 10-minute cookie, only if it passes the check.
- **Callback** (`src/app/auth/callback/route.ts`): after a successful sign-in, read and delete the cookie, re-check it, `redirect(next ?? '/')`. Failed sign-ins ignore it and clear it.
- **The check** (one small pure function, tested): accept only `^/meetings/<uuid>$`; anything else falls back to `/`.

## Constraints
- Next.js in this repo differs from older versions: read `node_modules/next/dist/docs/` for cookies and redirects before writing code.
- Log decision rows in `docs/decisions.md`.

## Left to the builder
Exact panel look (follow the existing card style), wording, icon, and where `next` is threaded in `signedIn()`. A test for the path check and for the callback fallback.
