# Lucky Wheel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Students and tutors spend 200 points per spin on a lucky wheel that wins shop items by rarity odds, earns lucky points, and feeds a lucky shop, all tuned by an admin in the UI.

**Architecture:** The whole spin and the lucky-shop purchase are Postgres functions (like `buy_item`): one transaction, one advisory lock per person, called by the server with the service key through `rpc()`. Odds, cost and bonuses are columns on the single `settings` row; per-item `on_wheel` and `lucky_price` are columns on `items`. Pure rules (odds validation, missing-rarity warning) live in a small non-server file so vitest can test them without the database.

**Tech Stack:** Next.js (this repo's version differs from older ones: read `node_modules/next/dist/docs/` before writing page or action code), Supabase Postgres, supabase-js, vitest against the local Supabase (`tests/helpers.ts`).

**Spec:** `docs/superpowers/specs/2026-12-18-lucky-wheel-design.md`

## Global Constraints

- A spin costs 200 points by default, taken from the role balance (`student` or `tutor`) that matches the shop.
- Default odds: normal 85, rare 10, epic 3, legendary 1.8, mythic 0.2 (percent, must total exactly 100).
- Default duplicate lucky-point bonus: normal 1, rare 2, epic 5, legendary 10, mythic 20. Every spin also gives 1 lucky point.
- Lucky points are per person and per role, never expire, never go below 0.
- A duplicate gives lucky points, never a refund. The ledger `kind` check is not changed.
- Wheel fallback when the rolled rarity has no item: the next lower rarity that has one. If nothing is found, the spin is refused and nothing is taken (the whole transaction rolls back).
- Refused when the wheel is off, when `shop_closed(user, role)`, or when a tutor-shop spin is made by someone who is not an approved tutor.
- Lucky shop: an item is sold there when `lucky_price is not null`; refused if owned, inactive, or the shop is closed.
- Admin functions use `require_admin_level(p_actor, true)` (owner only) and `log_event(..., p_owner_only => true)`; admin pages use `requireOwner()` and show 404 to others, like `admin/items`.
- Every new function: `revoke execute ... from public, anon, authenticated; grant execute ... to service_role;` in the same migration (0027 had to fix a forgotten grant).
- Migrations are applied to the live database with the Supabase CLI and need the owner's go-ahead first (Task 6).
- Decisions go in `docs/decisions.md`.

## Review Focus

1. Double click or two tabs spin with points for only one spin: exactly one succeeds, balance never below 0. (Task 1)
2. The rolled rarity has no item on the wheel: falls back lower; nothing lower: refused and no points or lucky points taken. (Task 1)
3. A student's spin never wins a tutor-shop item and the reverse; a closed shop or a non-tutor in the tutor wheel is refused. (Task 1)
4. The person owns every item on the wheel: each spin is a duplicate and still pays lucky points. (Task 1)
5. Admin saves odds that total 99 or 101, a negative number, or a lucky price of 0 or below: refused with a plain message. (Task 3)

---

## File Structure

- Create `supabase/migrations/0030_wheel.sql`: settings and items columns, `lucky` table, `lucky_balance`, `pick_rarity`, `spin`.
- Create `supabase/migrations/0031_lucky_shop.sql`: `lucky_buy`.
- Create `supabase/migrations/0032_wheel_admin.sql`: `update_wheel_settings`, new `update_item`.
- Create `src/lib/wheel-rules.ts`: pure rules, no `server-only`.
- Create `src/lib/wheel.ts`: server wrappers (`server-only`).
- Create `src/app/wheel/page.tsx`, `src/components/wheel.tsx` (client spinner), `src/components/lucky-shop.tsx`.
- Modify `src/lib/shop.ts` (Item type, `updateItem`), `src/components/header.tsx`, `src/app/admin/settings/page.tsx`, `src/app/admin/items/page.tsx`, `tests/helpers.ts` (`resetDb`), `docs/decisions.md`.
- Tests: `tests/wheel.test.ts` (database), `tests/wheel-rules.test.ts` (pure).

---

### Task 1: Spin in the database

**Files:**
- Create: `supabase/migrations/0030_wheel.sql`, `src/lib/wheel.ts`
- Modify: `src/lib/shop.ts` (add `on_wheel: boolean; lucky_price: number | null` to `Item`), `tests/helpers.ts`
- Test: `tests/wheel.test.ts`

**Interfaces:**
- Consumes: `balance()`, `shop_closed()`, `log_event()`, `rpc()`, `createItem()`, `resetDb`, `createUser`, `sql` from the test helpers.
- Produces:
  - SQL `public.lucky_balance(p_user uuid, p_role text) returns int`.
  - SQL `public.pick_rarity(p_roll double precision) returns text`: p_roll in [0,100) against the cumulative odds in `settings`, order normal, rare, epic, legendary, mythic.
  - SQL `public.spin(p_user uuid, p_role text) returns jsonb` = `{ rarity, duplicate, item, lucky_gained, lucky, points }` where `item` is `to_jsonb(items)` of the prize, `rarity` is the rarity actually given, `lucky` and `points` are the balances after.
  - TS `spin(userId: string, role: Role): Promise<SpinResult>` and type `SpinResult` in `src/lib/wheel.ts`; `luckyBalance(userId: string, role: Role): Promise<number>`.
  - `settings` columns: `wheel_on boolean default false`, `spin_cost int default 200 check (>= 0)`, `odds_normal|rare|epic|legendary|mythic numeric(5,2)` with a table check that they total 100, `dup_normal|rare|epic|legendary|mythic int default 1,2,5,10,20 check (>= 0)`. `items` columns: `on_wheel boolean not null default true`, `lucky_price int null check (lucky_price > 0)`. Table `public.lucky (user_id uuid references profiles on delete cascade, role text check in student/tutor, points int not null default 0 check (points >= 0), primary key (user_id, role))`, service_role only, RLS on.

- [ ] **Step 1: Make `resetDb` set the wheel to its starting values with the wheel on** (`update settings set wheel_on = true, spin_cost = 200, odds_* = 85,10,3,1.8,0.2, dup_* = 1,2,5,10,20`). Tests rely on it. Items already truncate with `cascade`.

- [ ] **Step 2: Write the failing tests in `tests/wheel.test.ts`** (helpers copied in style from `tests/shop.test.ts`: `give(userId, role, amount)` inserts a `correction` ledger row; `wheelItem(rarity, over)` creates an item with `createItem` and sets its price). Each test sets the odds it needs with `sql('update settings set odds_normal = ...')` so it is deterministic (for example 100% of one rarity). Tests:
  - `pick_rarity` boundaries with default odds: roll 0 → normal, 84.99 → normal, 85 → rare, 94.99 → rare, 95 → epic, 98 → legendary (cumulative 98.0 starts legendary), 99.8 → mythic, 99.99 → mythic.
  - `spin takes 200 points, gives the item, adds 1 lucky point`: odds 100% rare, one rare item, balance 500 → balance 300, item owned, `lucky` 1, result `duplicate: false`.
  - `a second spin on the only item is a duplicate and pays rare's bonus`: lucky 1 + (1 + 2) = 4, no second inventory row, ledger spend row has `item_id` null.
  - `not enough points is refused and nothing changes` (199 points: balance, lucky and inventory unchanged).
  - `two simultaneous spins with points for one: one succeeds` (`Promise.allSettled`, balance 0, lucky 1).
  - `falls back to the next lower rarity`: odds 100% mythic, only a rare item on the wheel → wins the rare, `rarity: 'rare'`.
  - `nothing at or below the rolled rarity refuses and takes nothing`: odds 100% normal, only a mythic item on the wheel → throws, balance and lucky unchanged.
  - `only items on the wheel, active, in the person's shop are drawn`: an inactive item, an `on_wheel = false` item and a tutor-shop item exist; a student spin never returns them (with a single eligible student item it always returns that one).
  - `wheel off, closed shop and non-tutor in tutor wheel are refused` (closed shop: insert a ban the way `tests/flags.test.ts` does; use the same helper).
  - `owning every item on the wheel: spins are duplicates and still pay lucky points`.

- [ ] **Step 3: Run `npm test -- tests/wheel.test.ts`.** Expected: FAIL (functions and columns missing).

- [ ] **Step 4: Write `0030_wheel.sql`** with the columns, table and the three functions. `spin` follows `buy_item`: take `pg_advisory_xact_lock(hashtext(p_user::text))` first; check `wheel_on`, role, tutor approval, `shop_closed`, balance; roll with `pick_rarity(random() * 100)`; choose the prize with `order by random() limit 1` from active, `on_wheel` items of `shop = p_role` and the rolled rarity, falling down the rarity order until one is found, else `raise exception 'The wheel has no prize for this roll, nothing was taken'`; insert inventory if not owned (`duplicate` otherwise); lucky gained = 1 plus `dup_<rarity>` of the rarity given when duplicate; upsert `lucky`; insert the ledger `spend` of `-spin_cost` (with `item_id` only when new); `log_event(p_user, 'wheel.spin', p_user, null, null, jsonb of rarity, item, duplicate, cost)`. Errors are `raise exception` with plain sentences ("You do not have enough points", "The wheel is switched off", "This shop is closed to you for now") so `rpc()` shows them. Revoke and grant as in Global Constraints.

- [ ] **Step 5: Apply the migration to the local database** (`npx supabase migration up`, the way 0029 was applied) **and run `npm test -- tests/wheel.test.ts`.** Expected: PASS.

- [ ] **Step 6: Write `src/lib/wheel.ts`** (`import 'server-only'`) with `SpinResult`, `spin` (`rpc<SpinResult>('spin', { p_user, p_role })`) and `luckyBalance`; add the two `Item` fields in `shop.ts`. Run the full `npm test` and `npm run lint`: all pass.

- [ ] **Step 7: Commit** (`git add supabase/migrations/0030_wheel.sql src/lib/wheel.ts src/lib/shop.ts tests/helpers.ts tests/wheel.test.ts`; message "Add the lucky wheel spin to the database").

---

### Task 2: Lucky shop purchase

**Files:**
- Create: `supabase/migrations/0031_lucky_shop.sql`
- Modify: `src/lib/wheel.ts`
- Test: `tests/wheel.test.ts`

**Interfaces:**
- Consumes: `lucky`, `lucky_balance`, `items.lucky_price` from Task 1.
- Produces: SQL `public.lucky_buy(p_user uuid, p_item uuid) returns void`; TS `luckyBuy(userId: string, itemId: string): Promise<void>` in `src/lib/wheel.ts`.

- [ ] **Step 1: Add failing tests** to `tests/wheel.test.ts`:
  - `lucky buy takes the price in lucky points and adds the item` (item `lucky_price` 50, lucky 60 → 10 left, item owned, points balance untouched).
  - `not enough lucky points is refused`; `an item with no lucky price is refused`; `an owned item is refused`; `an inactive item is refused`; `a closed shop is refused`; `a tutor-shop item needs an approved tutor`.
  - `two simultaneous lucky buys with lucky points for one: one succeeds`.
  - `an item can be in the lucky shop without being on the wheel` (`on_wheel = false`, `lucky_price` set → buyable, never won by a spin).

- [ ] **Step 2: Run them.** Expected: FAIL (`lucky_buy` missing).

- [ ] **Step 3: Write `0031_lucky_shop.sql`:** `lucky_buy` with the same lock, checks and plain error messages as `buy_item` ("This item is not in the lucky shop", "You do not have enough lucky points"), decrements `lucky.points`, inserts inventory, `log_event(..., 'wheel.lucky_buy', ...)`; revoke/grant. Add the TS wrapper.

- [ ] **Step 4: Apply locally and run `npm test -- tests/wheel.test.ts`.** Expected: PASS.

- [ ] **Step 5: Commit** ("Add the lucky shop purchase").

---

### Task 3: Admin rules and functions

**Files:**
- Create: `supabase/migrations/0032_wheel_admin.sql`, `src/lib/wheel-rules.ts`
- Modify: `src/lib/wheel.ts`, `src/lib/shop.ts` (`updateItem`)
- Test: `tests/wheel-rules.test.ts`, `tests/wheel.test.ts`

**Interfaces:**
- Consumes: `Item`, `Rarity`, `RARITIES` from `src/lib/rarity.ts`, `Role`.
- Produces:
  - `src/lib/wheel-rules.ts`: `type WheelConfig = { on: boolean; cost: number; odds: Record<Rarity, number>; dup: Record<Rarity, number> }`; `checkWheel(c: WheelConfig): string | null` (a plain sentence for the first problem, null when fine); `missingRarities(items: Item[]): { shop: Role; rarity: Rarity }[]` (rarities with no active `on_wheel` item, per shop, in `RARITIES` order).
  - `src/lib/wheel.ts`: `getWheelConfig(): Promise<WheelConfig>`; `updateWheelConfig(adminId: string, c: WheelConfig): Promise<void>` (runs `checkWheel`, throws `AppError` on a problem, then `rpc('update_wheel_settings', { p_actor, p_config })`).
  - `src/lib/shop.ts`: `updateItem(adminId, itemId, change: { rarity: string; active: boolean; onWheel: boolean; luckyPrice: number | null })`.
  - SQL `update_wheel_settings(p_actor uuid, p_config jsonb) returns void`; `update_item(p_actor uuid, p_item uuid, p_price int, p_active boolean, p_rarity text, p_on_wheel boolean, p_lucky_price int)` replacing the 5-argument version (drop it first, as 0022 did).

- [ ] **Step 1: Write failing pure tests in `tests/wheel-rules.test.ts`:** `checkWheel` returns null for the defaults; returns a sentence mentioning the total for odds summing to 99 and to 101; refuses a negative odd, a negative cost, a non-integer cost or bonus; accepts odds with decimals such as 1.8 and 0.2 (floating point: compare in hundredths, not with `===` on a float sum). `missingRarities`: with one active on-wheel normal item in the student shop returns every other rarity for student and all five for tutor; ignores inactive and off-wheel items.

- [ ] **Step 2: Run `npm test -- tests/wheel-rules.test.ts`.** Expected: FAIL (file missing).

- [ ] **Step 3: Implement `src/lib/wheel-rules.ts`.**

- [ ] **Step 4: Run it.** Expected: PASS.

- [ ] **Step 5: Add failing database tests to `tests/wheel.test.ts`:** `update_wheel_settings` by an owner changes the row and writes an audit row with `owner_only`; by a moderator or a plain user it throws; odds totalling 99 are refused by the table check even when the TypeScript check is bypassed (call `rpc` directly); `update_item` stores `on_wheel` and `lucky_price`, refuses `lucky_price` 0, and logs the change; an existing `tests/shop.test.ts` call of `updateItem` still works once its callers pass the new fields (update those calls).

- [ ] **Step 6: Run them.** Expected: FAIL.

- [ ] **Step 7: Write `0032_wheel_admin.sql`** (both functions, audit with `log_event(..., true)`, revoke/grant) and the TypeScript wrappers; `updateItem` keeps its price logic and passes the two new fields.

- [ ] **Step 8: Apply locally, run the full `npm test` and `npm run lint`.** Expected: PASS.

- [ ] **Step 9: Commit** ("Let an owner configure the wheel and the lucky shop").

---

### Task 4: The wheel page

**Files:**
- Create: `src/app/wheel/page.tsx`, `src/components/wheel.tsx` (client), `src/components/lucky-shop.tsx`
- Modify: `src/lib/wheel.ts`, `src/components/header.tsx`
- Test: `tests/wheel-state.test.ts`

**Interfaces:**
- Consumes: `spin`, `luckyBuy`, `getWheelConfig`, `luckyBalance`, `balance`, `shopState`, `activeItems`, `ownedWith`, `signedIn`, `requireUser`, `act`.
- Produces: `wheelState(userId: string): Promise<{ config: WheelConfig; roles: { role: Role; points: number; lucky: number; closed: boolean }[]; luckyItems: Item[] }>` in `src/lib/wheel.ts` (`roles` lists `student`, plus `tutor` only for an approved tutor; `luckyItems` are active items with a lucky price that the person does not own, cheapest first, from the cached `activeItems()`).

- [ ] **Step 1: Write a failing test `tests/wheel-state.test.ts`:** `wheelState` for a plain student returns one role; for an approved tutor returns two; `luckyItems` excludes owned items and items with no lucky price, sorted by `lucky_price`; shows `closed: true` for a banned role.

- [ ] **Step 2: Run it.** Expected: FAIL.

- [ ] **Step 3: Implement `wheelState`.** Run the test. Expected: PASS.

- [ ] **Step 4: Build the page.** `/wheel` (`signedIn('/wheel')`), role switch only for approved tutors (copy the shop's pattern), balances (points and lucky), the odds shown openly with the spin cost, a Spin button, and the lucky-shop list with a Buy button per item and "N more lucky points" for ones not yet affordable. The spin server action is not wrapped in `act()` (which redirects and would lose the result): it calls `assertSessionLive()`, then `spin(user.id, role)`, and returns `{ result }` or `{ error }` for an `AppError`, calling `revalidatePath('/', 'layout')` on success so the header balance and look refresh; the client component animates a CSS rotation that ends on a segment coloured for the returned rarity, then shows the prize or "You already have it: +N lucky points". The animation is skipped under `prefers-reduced-motion`, the result is in an `aria-live` region, and the Spin button is disabled while spinning, when the wheel is off ("The wheel is resting"), when the shop is closed, or when the balance is under the cost. Lucky-shop buying uses `act('/wheel', ...)` like the shop. Follow the shop page's card and sea styling.

- [ ] **Step 5: Add `{ href: '/wheel', label: 'Wheel' }` after Shop in `header.tsx`.**

- [ ] **Step 6: Verify in the browser** with `npm run dev` and the local database: give a test student points, spin until the animation, a duplicate and a refusal at low balance have each been seen; check the layout on a narrow screen. Run `npm test` and `npm run lint`. Expected: PASS and no new warnings.

- [ ] **Step 7: Commit** ("Add the lucky wheel page").

---

### Task 5: Admin screens

**Files:**
- Modify: `src/app/admin/settings/page.tsx`, `src/app/admin/items/page.tsx`

**Interfaces:**
- Consumes: `getWheelConfig`, `updateWheelConfig`, `missingRarities`, `updateItem` (new signature), `listItems`.
- Produces: nothing for other tasks.

- [ ] **Step 1: Settings page, new "Lucky wheel" section** below the points form, with its own form and server action: wheel on/off checkbox, spin cost, five odds inputs (`step="0.01"`) with the running total shown on the page after saving and a visible note that it must be 100, five duplicate-bonus inputs. Percent inputs are parsed with `Number`, empty or invalid input becomes an `AppError` through `checkWheel`. Show the `missingRarities` warnings as a list ("Tutor shop has no active mythic item on the wheel").

- [ ] **Step 2: Items page:** each row gets "On the wheel" (checkbox, default checked for existing rows) and "Lucky-shop price" (number, empty means not sold); the `change` action passes `onWheel` and `luckyPrice` (empty string becomes `null`, anything else must be a whole number above 0) and still calls `updateTag('items')`.

- [ ] **Step 3: Verify in the browser** as an owner: change the cost and odds and see them on `/wheel`; a total of 99 is refused with a sentence; put an item in the lucky shop and see it listed; turn the wheel off and see the page rest; a moderator still gets 404 on these pages. Run `npm test` and `npm run lint`. Expected: PASS.

- [ ] **Step 4: Commit** ("Add the lucky wheel to the admin pages").

---

### Task 6: Decisions and going live

**Files:**
- Modify: `docs/decisions.md`

- [ ] **Step 1: Add a "Lucky wheel (2026-12-18)" section to `docs/decisions.md`** with one row per decision, in the file's table style (decision, who, why): owner's idea of a wheel with points and rare items; points back replaced by lucky points on a duplicate (Owner); owner's odds 50/40/9/1 and lucky thresholds 200/400 replaced by the starting numbers because they paid out about 755 points per spin and could never be reached (Claude proposed, Owner agreed); epic added (Owner); spin cost 200 (Owner); everything admin-editable, lucky shop per item (Owner); whole spin in one database function (Owner, from two options); fallback to a lower rarity (Claude); the wheel is off in a new database until an owner switches it on (Claude); a roll with nothing at or below it is refused with nothing taken (Claude); duplicate bonuses 1/2/5/10/20 (Claude, owner agreed); odds shown openly on the page (Claude).

- [ ] **Step 2: Ask the owner before touching the live database.** On their yes: link status check, `npx supabase db push --linked` (check the command against the CLI help and the memory note "Supabase CLI and live DB"), confirm functions have `service_role` grants, confirm with a query that `settings.wheel_on` is false. Do not switch the wheel on; the owner does that in the admin page after adding items and checking the odds.

- [ ] **Step 3: Commit the decisions** ("Record the lucky wheel decisions").
