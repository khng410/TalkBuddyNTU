# Shop paging, shop switch, filter and sort (short design)

Owner asked (2026-12-17). Written after the owner's answers in conversation.

## Intent
The shop has about 315 items. Students should find one fast on a phone or laptop. Paging for My classes and Your past classes is already built and is not part of this change.

## Goals
- The shop shows 10 items per page: 5 columns (two rows) on wide screens, 3 or 2 columns on smaller ones.
- An approved tutor switches between Student shop and Tutor shop with a two-part switch under the title, in the style of the item tabs. One shop shows at a time. Students see no switch.
- Filter: kind (existing tabs), rarity (the "tag"), price (a two-handle slider, added later at the owner's request; the address still holds `min` and `max` points), name search.
- Sort: price low to high, price high to low, name A to Z, name Z to A. Default is price low to high (today's order).
- Every choice lives in the address (`shop`, `kind`, `rarity`, `min`, `max`, `q`, `sort`, `page`). Changing a filter, the sort or the shop goes back to page 1.

## Non-goals
- Free-text tags, which would need a database change and tagging 315 items by hand.
- Remembering each shop's own page when switching back.
- Database-side filtering and paging.

## Approaches considered
1. One `page` per shop in the address: fixes the shared-page glitch but keeps both shops on screen, which is long with filters. Dropped when the owner chose a switch.
2. Switch plus one `page` (chosen, owner's idea): one shop at a time, so one page number is that shop's.
3. Single icon button like the light/dark toggle: does not say which shop you are in. Replaced by a two-part pill with both names.

## Decisions (the builder's calls, to be checked)
- Filtering and sorting stay in memory in one small pure function, `src/lib/shop-view.ts`, with a test. 315 items is small. Upgrade to database queries if the shop grows to thousands.
- Filter box is a plain GET form with a search field, a rarity select, a price slider, a sort select and an Apply button; `shop` and `kind` ride along as hidden fields. Works without scripts.
- A bad number in min or max is ignored. Name search is case-insensitive, matches part of the name.
- Items the user owns still show when deactivated (as today) and obey the filters.
- No match shows "Nothing matches." with a Clear link back to the shop and kind only.
- `KindTabs` and `Pager` links keep the other filters.
- The points balance and the closed-shop notice show for the shown shop only.

## Left to the builder
Exact wording of labels, spacing, and where the form sits (above the item grid, inside the sea panel).
