# Lucky wheel: design

Date: 2026-12-18. Size: project. Status: awaiting owner approval.

## Intent and why
Points are earned slowly (10 per class for a student, 20 for a tutor, 2 counted classes a day) and the only use is the shop. A lucky wheel gives people something to spend points on and something to chase: pay 200 points, spin, maybe win a rare shop item. It is meant to reward people who keep attending classes. Points are not money and nothing real is won.

## Goals
- A **Lucky wheel** page for students and tutors. A spin costs points from the person's own role balance (student points for the student shop, tutor points for the tutor shop, like the shops today).
- A spin wins an item from that role's shop, picked by rarity odds. The result is decided on the server before the wheel animates.
- **Lucky points:** every spin gives 1. Landing on an item the person already owns gives extra lucky points instead of a refund (by rarity). Lucky points are kept per role, never expire, and are spent in a **lucky shop** that sells chosen items directly.
- The **admin changes everything in the UI**, no code or redeploy: spin cost, odds, duplicate bonuses, wheel on/off, which items are on the wheel, which are in the lucky shop and at what lucky-point price.

## Non-goals / anti-goals
- No real-money value, no real goods, no buying points. No refunds of points.
- No free daily spin, multi-spin, trading or gifting. No spin history page (the ledger and the log keep it).
- Anti-goal: the wheel must never be a cheaper way to get items than the shop, on average, and a spin must never take points without giving a prize.

## Constraints
- Next.js here differs from older versions: read `node_modules/next/dist/docs/` before writing page or action code.
- Points live in the append-only `ledger`; `balance()`, advisory lock per person, `shop_closed()`, `log_event()` and the admin audit pattern (`require_admin_level`, `create_item` / `update_item`) already exist and are reused.
- Changes to the live database go through a migration applied with the Supabase CLI (`--remote`), with `service_role` grants. Log decisions in `docs/decisions.md`.

## Approaches
- **A. The whole spin in one database function (chosen, recommended).** Like `buy_item`: lock the person, check balance and that the shop is open, take the cost, roll rarity, pick an item, give it or add duplicate lucky points, log. Atomic, safe against double clicks and tampering, odds are settings. Cost: logic in SQL; randomness is Postgres `random()` (fine, nothing real is won).
- B. Roll in app code, record with a second call. Easier to test in TypeScript, but two steps can half-finish (charged, no prize) and double-spend protection must be rebuilt. Rejected.

## Design
**Spin rules (starting values, all admin-editable):**
- Cost 200 points.
- Odds: normal 85%, rare 10%, epic 3%, legendary 1.8%, mythic 0.2% (stored as percentages with decimals; must total 100).
- Roll rarity, then pick a random item with `active` and `on_wheel` in that role's shop and that rarity. If the rarity has none, fall back to the next lower rarity that has some (so a spin never fails after taking points). If nothing at all is on the wheel, the spin is refused before any points are taken.
- New item: added to inventory. Already owned: no item, bonus lucky points instead, by rarity: normal +1, rare +2, epic +5, legendary +10, mythic +20.
- Every spin: +1 lucky point. Ledger gets one `spend` entry of the cost (with the item when it is new); the event is logged.
- Refused when the wheel is switched off or `shop_closed()` for that role.

**Lucky shop:** an item is in it when it has a lucky-point price (any rarity, per item, set by the admin; empty = not sold). Buying takes lucky points and adds the item, refused if already owned or the shop is closed. Typical use: a legendary at 50, a mythic at 100. An item can be on the wheel, in the lucky shop, or both.

**Data:**
- `settings`: spin cost, five odds, five duplicate bonuses, `wheel_on`.
- `items`: `on_wheel boolean default true`, `lucky_price int null`.
- Lucky points per person and role: a small append-only table (like the ledger) with a balance function, or a column kept in one row; builder's call, but it must be updated in the same transaction as the spin.
- The ledger's `kind` check stays as is (no refund kind needed).

**Admin UI** (extends existing pages): Settings page gets a "Lucky wheel" section (cost, odds with a total and a warning if not 100, duplicate bonuses, on/off). Each item row gets "On the wheel" and "Lucky-shop price". A warning lists any shop and rarity with no item on the wheel. Every change is audited like item changes today.

**Person's UI:** a `/wheel` page (linked from the nav near the shop) with the role switch the shop uses, balance, lucky points, the spin button, the wheel animation landing on the server's result, and the odds shown openly. A lucky-shop list on the same page with a Buy button and how many lucky points are still needed.

## Left to the builder
Wheel look and animation (follow existing card and sea style), exact wording, how lucky points are stored, error messages, tests: odds over thousands of simulated spins, no double spend, fallback, duplicate bonus, closed shop, lucky-shop purchase, admin validation. Starting numbers above are my proposal from the owner's idea and the earn rate: the owner's own were 50/40/9/1 odds, lucky thresholds 200 and 400, which would pay out about 755 points per spin on average and could never be reached, so they were replaced.
