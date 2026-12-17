# Shop and sign-in load: spend less server work per click

Written 2026-12-17 after the owner's answers in conversation. Four stages, in the owner's order: A, then D, then B and C.

## Intent
About 22,000 students could use the site; the owner plans for a peak of about 1000 at the same moment. Today every click on a page button, filter or sort asks the server to build the page again, and one page view costs about 7 calls: 2 to Supabase's sign-in service (the check in front of every page, and again when the page asks who is signed in), 1 for the profile, and 4 for the shop (items, owned items, points, closed). Nothing is cached. The owner calls this waste and wants it gone, most of all on the pages used most.

## Goals
- A: no network call to the sign-in service per request, on every page of the app (a call only when a token needs refreshing, about hourly per person).
- D: First, Previous, Next, Last, filters, sort, kind tabs, price slider, the shop switch and name search in the shop cost the server nothing: no request per click.
- B: the item list is read once and shared by everyone, not read again per person per page view.
- C: the per-person shop reads (owned items, points, closed) become one call.
- After all four, a shop page view costs 2 calls (profile, one shop-state call) plus 0 sign-in calls, and a click inside the shop costs 0.

## Non-goals
- Promising a number of users the free plans can carry; no load test is part of this (a later, separate step, and against a test database, never the live one).
- Making My classes, Your past classes or other pages client-side; they get only stage A. Their pager still goes to the server (cheap lists, 4 or 5 calls).
- Redis, a new host, or changing the free plans.
- Changing what a student can see or buy.

## Anti-goals
- A person who is blocked or deactivated must still be turned away at once (the profile is read from the database on every request; stage A must not change that).
- A buy, wear or take-off must still be decided by the server and the database, never by the browser's copy of the list.
- A stale list must not let someone buy an item that was switched off: the buy still checks.

## Constraints
- Free plans (Supabase, Vercel); no new paid service.
- Next.js 16.5: read the bundled docs in `node_modules/next/dist/docs/` before writing page, caching or navigation code (AGENTS.md).
- The shop page keeps working when opened from a link with filters and pages in the address (`shop`, `kind`, `rarity`, `min`, `max`, `q`, `sort`, `student_page`, `tutor_page`).
- Stage C needs a database migration; the owner runs migrations.

## Approaches considered
1. **A, sign-in token checked on the server with the library's `getClaims`** (chosen, first). Saves 2 calls on every page. Catch: it only avoids the network call when the project uses asymmetric signing keys (the local project does; the live one is unchecked); signing out elsewhere takes effect when the token expires (about an hour).
2. **D, shop browsing in the browser** (chosen, second). All of a shop's items (210 student, 105 tutor, about 30 KB) are sent once; paging, filtering and sorting happen in the browser. Catch: only fine for a few hundred items; a few thousand would need server paging again.
3. **B, cache the shared item list** (chosen, third). One read for everyone, cleared when an admin changes an item. With D it serves the first page load only.
4. **C, one database call for the per-person shop state** (chosen, fourth). 3 calls become 1; needs a migration.
5. Rejected: rate limiting or bot protection as the fix (it limits abuse, it does not remove waste; can be added later from the Vercel dashboard).

## Design

### A. Sign-in check without the network
- `src/proxy.ts`: replace `getUser()` with `getClaims()`; it still refreshes and re-sets the cookie when the token is near expiry.
- `currentUserId` in `src/lib/session.ts`: read the id from the claims (`sub`) instead of `getUser()`. Still asked once per page (React `cache`).
- Everything else that decides access (blocked, deactivated, tutor, admin) already reads the profile from the database and stays as is. The sign-in callbacks keep `getUser()`.
- Owner step before shipping: confirm in the Supabase dashboard (Project Settings, JWT Keys) that the live project uses asymmetric signing keys. If not, the code still works, with the same calls as today.

### D. Shop browsing in the browser
- The server page loads, for each shop the person may see (student; plus tutor for approved tutors): the active items and the active-or-owned items, the person's owned items, points and closed flags, and hands them to one client component, `ShopBrowser`.
- `ShopBrowser` holds the choices (shop, kind, rarity, min, max, name, sort, one page per shop) in state, shows them by pure functions (the earlier in-memory `shopView`, restored from commit 6e10494's history and extended with one page per shop), and keeps the address in step: `history.pushState` for shop, kind, page and sort changes, `replaceState` while typing; opening a link or refreshing restores the same view.
- Filters apply instantly (no Apply button); Clear stays. Pager, kind tabs, switch and filter become client components that change state instead of following links. First/Previous/Next/Last keep their disabled states and the short phone label.
- Buy, wear and take off stay server actions passed in from the page; after an action the person comes back to the same shop, page and filters as today, with fresh data.
- The database-side `searchItems` is retired (its code and tests replaced by tests of the pure view functions); `listItems` is used by the page.
- The sort by name uses the browser's own text order (`localeCompare`), so it can differ slightly from today's database order.

### B. Cache the shared item list
- The active items per shop are cached on the server (about 5 minutes) with a tag, and the tag is cleared when an admin creates or edits an item.
- Inactive items the person owns come from their owned-items read (that read returns the whole item), not from the cache.

### C. One call for the person's shop state
- A database function returns owned items, points per role and the closed flags for a person in one call; the page uses it instead of three reads. Migration file added for the owner to run. C ships last and only once the migration has been run; until then the page keeps using the three reads.

## Decisions made by the builder's author (to check)
- One design for four stages, each shippable on its own and in order; a stage that fails its check stops the ones after it.
- Instant filtering instead of an Apply button.
- Browser text order for name sort.
- 5 minutes for the item cache; clearing on admin change makes it safe.

## Left to the builder
Component and file names beyond those given, exact cache API (read the Next docs), wording, and test layout. Two things to check while building: the shop tile and the helpers it imports must work in the browser (nothing server-only), and the closed-shop rule (`shopClosed`) must be reproduced exactly inside the stage C database function.

## How we will know (checks per stage)
- A: with the dev server and the network log, a signed-in page view makes no call to the sign-in service; a blocked account is still sent to its warnings page; signing in and out still work; stale-token refresh still works (set a short token life locally).
- D: in the browser's network tab, ten clicks through pages, filters and sorts make no requests; opening a link with filters in the address shows the same view; Back steps through pages; buying returns to the same page.
- B: two people loading the shop make one item read; editing an item in admin shows up on the next load.
- C: the shop page view makes one shop-state call instead of three.
- Throughout: the full test suite, the build, and a look at the shop as a student and as a tutor.
