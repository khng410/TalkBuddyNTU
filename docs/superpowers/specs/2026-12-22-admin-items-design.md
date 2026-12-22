# Admin "Shop items" page redesign

## Context
`/admin/items` is one long list of about 319 items sorted by price, with one Save button per item and no search, filter or delete. Owners want to find items quickly and change or delete many at once.

**Goals:** group by rarity, find, edit, delete one or many, see how many people own each item.
**Not goals:** refunds or taking items from people; new item kinds; changes to the shop players see; restoring deleted items.
**Would be a failure:** anyone loses an item or points history; an owner deletes or changes more than they meant to.

## Approaches
- **A. Load all items once, filter and tick in the browser (chosen by the owner).** Instant, ticks survive paging and filtering, matches the shop. More browser code; fine for hundreds of items, not thousands.
- B. Server reloads on each filter or page. Less browser code, but slow clicks and ticks lost.
- C. Spreadsheet table with "Save all". Quick for many different edits, cramped on phones, easy to change by mistake.

## What the owner sees
```
[All 319] [Normal 150] [Rare 100] [Epic 50] [Legendary 10] [Mythic 5]
Shop ▾  Kind ▾  Shown/Hidden ▾  Sort ▾  Search…
☐ Select all matching   3 selected: Show · Hide · Wheel on/off · Rarity ▾ · Lucky price · Delete
☐ 🎩 Top hat   rare · student hat · 450 points · 12 own it        [Edit] [Delete]
                              ‹ pager, 20 a page ›
[Add an item]  (the form as today)
```
- **Edit** opens the row: name, look, rarity, shown, on wheel, lucky price, Save.
- **Delete** (one or many): confirm box with the numbers, e.g. "Delete 3 items? 1 is owned by people and will be hidden instead." Afterwards: "2 deleted, 1 hidden".

## Rules
- Owned (in anyone's collection or points history) is never removed, only hidden (owner's choice). Unowned is deleted for good.
- "Select all" ticks everything matching the filters, on all pages. Ticks stay when filters change, and the bar says how many ticked items are not shown (my call).
- A bulk action is all or nothing, and each item is written to the admin log.
- Changing rarity gives each item its own random price in the new range, unless its price already fits (as today).
- A bulk lucky price left empty removes the items from the lucky shop.
- Owners only, checked in the database.
- Renaming or changing the look also changes it for people who own the item.

## Implementation
- `supabase/migrations/0033_admin_items.sql`, each function with `grant execute ... to service_role`, revoked from others:
  - `admin_items()`: items plus owner count, as one jsonb (avoids the 1000-row read limit).
  - `edit_items(p_actor, p_ids, p_patch, p_prices)`: changes only the fields in the patch; `require_admin_level(..., true)`, `log_event('item.change')`.
  - `delete_items(p_actor, p_ids)`: deletes unowned, sets `active = false` on owned, returns both counts, logs `item.delete` / `item.change`.
  - Keep the old `update_item` so the live site works between migration and deploy.
- `src/lib/shop.ts`: `adminItems`, `changeItems`, `deleteItems`; same validation as `createItem` / `updateItem`; `updateItem` goes through `changeItems`.
- `src/lib/items-view.ts`: pure filter, sort, page (a small sibling of `browse` in `src/lib/shop-view.ts`, which needs a single shop).
- `src/components/admin-items.tsx` (client): the list. Reuse `Pager` with `onGo`, `ConfirmDialog` (`components/ui/alert-dialog.tsx`), `KINDS`, `RARITIES`, `rarityRange`, `ShopArt`, `RarityTag`.
- `src/app/admin/items/page.tsx`: server actions with `requireOwner`, `act`, `updateTag('items')`; keeps filters in the address after an action.
- `docs/decisions.md`: record these choices.
- Read the relevant Next.js guide in `node_modules/next/dist/docs/` first (AGENTS.md).

## Verification
- `tests/admin-items.test.ts`: non-owner refused; unowned deleted; owned hidden and still in inventory; bulk edit changes only the named fields; prices fit the rarity; log rows written.
- `tests/items-view.test.ts`: filters, sort, paging.
- `npm test` (this erases the local database; re-seed with the two files in `supabase/seed/`), `npm run build`.
- By hand, locally, in the browser: filter, tick across pages, bulk hide, delete, edit; check a phone width and dark mode.
- Going live is a separate step needing the owner's yes: backup, migration first, then the code. The final demo is 2026-12-26, so merge only after the check by hand.
