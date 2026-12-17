# Shop paging, switch, filter and sort Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The shop shows one shop at a time, 10 items per page, with kind, rarity, price and name filters and four sort orders, all kept in the address.

**Architecture:** A pure function `shopView` filters, sorts and pages the items in memory; the Shop page reads the address, calls it, and renders a switch, a GET filter form, the grid and the existing `Pager`. No database change.

**Tech Stack:** Next.js App Router (read `node_modules/next/dist/docs/` before writing page code, per AGENTS.md), Vitest, existing `paged` and `Pager`.

**Spec:** `docs/superpowers/specs/2026-12-17-shop-paging-filter-design.md`

## Global Constraints

- 10 items per page; 5 columns on `lg`, 3 on `sm`, 2 below.
- Sort values: `price-asc` (default), `price-desc`, `name-asc`, `name-desc`.
- Address keys: `shop`, `kind`, `rarity`, `min`, `max`, `q`, `sort`, `page`. Changing a filter, sort or shop resets to page 1.
- Rarity is the only "tag": values from `RARITIES` in `src/lib/rarity.ts`.
- Only approved tutors see the switch; students never see it. `?shop=tutor` from a student is ignored.
- Owned items stay visible when deactivated, and obey the filters.
- No commits unless the owner asks.

## Review Focus

- `min` greater than `max`: shows "Nothing matches.", no crash.
- `min`/`max`/`page` that are not numbers, negative, or fractional: ignored or pulled into range.
- A `q` with capitals, spaces around it, or regex characters (`(`, `*`): matches plainly.
- A `rarity` or `sort` value that is not in the lists: treated as "all" / default.
- Student asking for `?shop=tutor`: sees the student shop.

---

### Task 1: `shopView`

**Files:**
- Create: `src/lib/shop-view.ts`
- Test: `tests/shop-view.test.ts`

**Interfaces:**
- Produces: `type ShopQuery = { kind?: string; rarity?: string; min?: string; max?: string; q?: string; sort?: string; page?: string }` and `shopView<T extends { type: string; rarity: Rarity; price: number; name: string }>(items: T[], query: ShopQuery, size?: number): { rows: T[]; page: number; pages: number; total: number; sort: Sort }`; also `SORTS: readonly [Sort, string][]` (value and label) and `type Sort`.
- Consumes: `paged` from `src/lib/paging.ts`, `RARITIES` from `src/lib/rarity.ts`.

- [ ] **Step 1: Write the failing test** `tests/shop-view.test.ts` with items `{type, rarity, price, name}`: (a) default sort is price ascending; (b) `sort=name-desc` orders Z to A, case-insensitive; (c) `kind=hat`, `rarity=epic`, `min=10&max=500`, `q=" DRA "` each filter as described, and `q='('` matches a name containing `(`; (d) `min=500&max=10` gives `rows: []`, `total: 0`; (e) `min='x'`, `rarity='bogus'`, `sort='bogus'` behave as no filter / default; (f) 25 matches with size 10 and `page='3'` gives 5 rows, `pages: 3`.
- [ ] **Step 2: Run** `npx vitest run tests/shop-view.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `shopView` in `src/lib/shop-view.ts` (size default 10). Filter, then sort (ties by name), then `paged`. Name match is a plain case-insensitive substring after trimming; a price bound counts only if it parses as a whole number ≥ 0.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 2: Switch, filter form, tab links

**Files:**
- Create: `src/components/shop-switch.tsx`, `src/components/shop-filter.tsx`
- Modify: `src/components/kind-tabs.tsx`

**Interfaces:**
- Consumes: `SORTS`, `RARITIES`, `Role`.
- Produces: `ShopSwitch({ current: Role; base: string })`; `ShopFilter({ shop: Role; kind: string; values: { q: string; rarity: string; min: string; max: string; sort: string } })`; `KindTabs` accepts a `base` that already holds a `?query` (links use `&` then).

- [ ] **Step 1:** In `KindTabs`, build each link as `base` plus `kind=` joined with `?` or `&` as `Pager` does; "All" links to `base` alone. `/profile` (no query) must render the same links as today.
- [ ] **Step 2:** `ShopSwitch`: a nav styled like `KindTabs`, two links "Student shop" and "Tutor shop" to `${base}shop=student|tutor` (base without `shop`, `kind`, `page`), `aria-current` on the current one.
- [ ] **Step 3:** `ShopFilter`: a server-rendered `<form>` (GET, `action="/shop"`) with hidden `shop` and `kind`, a search input `q`, a rarity `<select>` (All plus `RARITIES`), number inputs `min` and `max` (labelled "Min points", "Max points"), a sort `<select>` from `SORTS`, an Apply button (`SubmitButton`) and a Clear link to `/shop?shop=…&kind=…`. Every control has a label for screen readers.
- [ ] **Step 4:** `npx tsc --noEmit` and `npx eslint src/components`. Expected: no output.

### Task 3: Shop page

**Files:**
- Modify: `src/app/shop/page.tsx`, `docs/decisions.md`

**Interfaces:** Consumes everything above; produces the finished page.

- [ ] **Step 1:** Read `shop` from the address; for a student it is always `student`, for an approved tutor `tutor` only when asked. Replace the loop over both shops with the single chosen shop; keep the sea scene, points pill, closed notice and tile grid. Show `ShopSwitch` (tutors only), then `KindTabs` and `ShopFilter`. Keep the `<h2>` as today (visible for tutors, `sr-only` for students).
- [ ] **Step 2:** Items for the shop = those of that shop that are active or owned; pass them to `shopView`. Grid classes: `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`. Empty result: `Empty title="Nothing matches."` with a Clear link; an empty shop keeps "Nothing here yet.".
- [ ] **Step 3:** Build the `Pager` and `KindTabs` bases from the active filters (everything except `page`, and except `kind` for `KindTabs`).
- [ ] **Step 4:** Add row 169 to `docs/decisions.md` (switch, filters, rarity as tag, name search, 10 per page, in-memory, owner asked).
- [ ] **Step 5: Verify:** `npx tsc --noEmit`, `npx eslint src`, `npx vitest run tests/shop-view.test.ts tests/paging.test.ts`; then run the app and, as a student and as an approved tutor, check: the switch shows only for the tutor; 10 items in two rows on a wide window; each sort order; a filter that matches nothing; page 2 keeps the filters; `?shop=tutor` as a student shows the student shop. Report anything not checked.
