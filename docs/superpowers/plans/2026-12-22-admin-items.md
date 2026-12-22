# Admin Items Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `/admin/items` lets an owner find, group by rarity, edit and delete items, one or many.

**Architecture:** Three database functions do the reads and writes atomically; `lib/shop.ts` validates; a pure `lib/items-view.ts` filters in the browser; one client component draws the list.

**Tech Stack:** Next.js 16 App Router, Supabase (Postgres), Tailwind, vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-admin-items-design.md`

## Global Constraints
- An item in anyone's inventory or ledger is never deleted, only hidden (`active = false`).
- Writes are owners only, checked in the database, and each item is logged.
- Every new SQL function: revoke from public, anon, authenticated; grant execute to service_role.
- No new dependency. 20 items a page. Old `update_item` stays.
- No push and no live database change without the owner's yes.

## Review Focus
- An item referenced only by the ledger (not in inventory): hidden, not an error.
- Empty selection refused; an already-deleted or repeated id is ignored or counted once.
- Blank or over-60 name refused; renaming several at once refused.
- A nonsense address (`?page=x&rarity=gold`) falls back to defaults.
- Page number past the end after a delete shows the last page.

---

### Task 1: Database functions and library

**Files:** Create `supabase/migrations/0033_admin_items.sql`, `tests/admin-items.test.ts`; modify `src/lib/shop.ts`.

**Interfaces (produces):**
- `type AdminItem = Item & { owners: number }`
- `type ItemPatch = { name?: string; look?: string; rarity?: string; active?: boolean; onWheel?: boolean; luckyPrice?: number | null }`
- `adminItems(): Promise<AdminItem[]>`
- `changeItems(adminId: string, ids: string[], patch: ItemPatch): Promise<number>`
- `deleteItems(adminId: string, ids: string[]): Promise<{ deleted: number; hidden: number }>`
- SQL: `admin_items() returns jsonb` (rows ordered by price then name; `owners` = distinct users over inventory and ledger), `edit_items(p_actor uuid, p_ids uuid[], p_patch jsonb, p_prices jsonb) returns int` (patch keys are column names; an absent key leaves the column; `lucky_price: null` clears it; `p_prices` is `{id: price}`), `delete_items(p_actor uuid, p_ids uuid[]) returns jsonb`.

- [ ] **Step 1: Write failing tests** with these names and assertions:
  - "only an owner may edit or delete": moderator gets `Only an owner can do this` from both.
  - "an unowned item is deleted, an owned one is hidden and kept": result `{ deleted: 1, hidden: 1 }`; inventory row still there; hidden item `active === false`; audit has `item.delete` and `item.change`.
  - "an item only in the ledger is hidden": `{ deleted: 0, hidden: 1 }`.
  - "repeated and unknown ids": `[a, a, randomUUID()]` gives `{ deleted: 1, hidden: 0 }`; `[]` throws `Choose at least one item`.
  - "a bulk edit changes only the named fields": two items, patch `{ active: false }`; rarity, price, name, lucky_price unchanged; 2 `item.change` rows.
  - "a new rarity gives each item a price in its range": patch `{ rarity: 'rare' }`, both prices 400 to 500.
  - "name and look, one item only": patch `{ name: ' New ', look: '🐙' }` stores `New`; blank and 61 characters throw `Enter a name (up to 60 characters)`; two ids throw `Rename one item at a time`.
  - "lucky price": 50 sets it, `null` clears it, 0 throws the existing lucky-price message.
  - "owners are counted once each": item in inventory and ledger of one user has `owners === 1`.
  - "a visitor cannot call the functions": `anon().rpc(...)` errors for all three.
- [ ] **Step 2:** `npx vitest run tests/admin-items.test.ts`, expect FAIL.
- [ ] **Step 3:** Write the migration (`delete_items` locks the rows `for update` first) and apply it to the local database only.
- [ ] **Step 4:** Implement the three functions in `lib/shop.ts`; prices with `inRange` / `rarityPrice`; `updateItem` keeps its signature and calls `changeItems`.
- [ ] **Step 5:** `npx vitest run tests/admin-items.test.ts tests/wheel.test.ts tests/shop.test.ts`, expect PASS.
- [ ] **Step 6:** Commit "Add editing and deleting many shop items".

### Task 2: Filter and sort rules

**Files:** Create `src/lib/items-view.ts`, `tests/items-view.test.ts`.

**Interfaces (produces):**
- `type ItemChoices = { rarity: string; shop: '' | Role; kind: string; shown: '' | 'shown' | 'hidden'; q: string; sort: Sort; page: number }` (`Sort` from `shop-view`; `kind` is `'all'` or one of `TYPES`)
- `readItemChoices(search: string): ItemChoices`, `writeItemChoices(c: ItemChoices): string`
- `browseItems<T extends Item>(items: T[], c: ItemChoices, size = 20): { matching: T[]; rows: T[]; page: number; pages: number; counts: Record<'all' | Rarity, number> }` (`counts` apply every filter except rarity)

- [ ] **Step 1: Write failing tests:** each filter narrows; `counts` ignore the rarity choice; 45 items give 3 pages and `page: 9` shows page 3; `readItemChoices('page=x&rarity=gold&kind=zzz&sort=no')` equals the defaults; write then read round-trips; defaults write `''`.
- [ ] **Step 2:** `npx vitest run tests/items-view.test.ts`, expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command, expect PASS.
- [ ] **Step 5:** Commit "Add the filter rules for the admin items list".

### Task 3: The page

**Files:** Create `src/components/admin-items.tsx`; modify `src/app/admin/items/page.tsx`, `src/lib/web.ts`, `docs/decisions.md`.

**Interfaces:**
- Consumes: Tasks 1 and 2.
- Produces: `answer(where: string, run: () => Promise<string>): Promise<{ error?: string; done?: string }>` in `lib/web.ts` (like `attempt`, without redirect, so ticks survive a refusal); `AdminItems({ items, initial, change, remove })` where `change(ids, patch)` and `remove(ids)` return that shape.

- [ ] **Step 1:** Read the server-actions guide in `node_modules/next/dist/docs/`.
- [ ] **Step 2:** Add `answer`; in the page, `change` and `remove` actions use `requireOwner`, `updateTag('items')`; `done` reads "N changed" or "N deleted, M hidden". The add form stays.
- [ ] **Step 3:** Build the component as the spec's sketch: rarity tabs with counts, shop/kind/shown/sort selects, search, select all matching, bulk bar (with "K not shown"), row with owners, Edit form, Delete. `ConfirmDialog` for every delete ("Delete N items? K are owned by people and will be hidden instead.") and for bulk changes. Clear ticks only on success. Address follows filters with `history.replaceState`.
- [ ] **Step 4:** Add the decisions rows.
- [ ] **Step 5:** `npx tsc --noEmit && npm run lint && npm test && npm run build`, expect all to pass; re-seed local items afterwards.
- [ ] **Step 6:** Check by hand locally: filter, tick across pages, bulk hide, delete, edit, phone width, dark mode.
- [ ] **Step 7:** Commit "Redesign the admin items page".
