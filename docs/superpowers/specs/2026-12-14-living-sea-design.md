# The living sea: design

2026-12-14. Follows `2026-12-14-ui-redesign-design.md`.

## Intent

The sea, the boat and the drawn icons are only on the home page. After sign-in the app is white cards on pale blue. The owner wants it interactive, on theme everywhere, animated, unmistakably ours, and felt when people use it, to compete well in the faculty software competition (submit 2026-12-18, live final 2026-12-26). We read "performance" as the best-looking result, not speed.

## Goals

- The sea is on every screen, and changes by itself with the time in Nha Trang.
- A character of our own that people remember: **Gió**, a seagull.
- The moments that matter (booking, earning, finishing a class) are visible and pleasant.

## Non-goals

- No second layout. Only scenery changes with the time; text, buttons and positions stay.
- No database changes and no new rules. No new dependencies.

## Anti-goals

- A screen that looks good but no longer works.
- Motion that delays a task, covers a button, or ignores "reduce motion".
- Text that becomes hard to read over scenery.

## Approaches

| | What | Trade-off | Outcome |
|---|---|---|---|
| A | One layout; drawn scenery follows the time of day | One set of screens to test | **Chosen** |
| B | Two or more full layouts that switch | Every screen built and tested twice; does not fit before 18/12 | Not chosen |
| C | Photos or a ready-made animation pack | Quick, but not our own, and heavier to load | Not chosen |

## The design

**Time of day** (Nha Trang, UTC+7): dawn 05–08, day 08–17, sunset 17–19, night 19–05. It updates while the page stays open. In the dark theme the sea is always night, so dark pages do not get a bright sky. `?sea=dawn|day|sunset|night` shows one on demand, for the demo.

**Gió** is drawn in SVG. Gió waits on empty lists and "not found", flies while loading, and cheers on a booking.

**Sea strip** under the header on signed-in pages (sky, sun or moon, waves, gull, boat), short enough to leave the page's content visible on a phone. Sand, shells and reef above the footer.

**Class list:** each card has a sea animal chosen by its language (a default for unknown ones), "2 of 5 left" or "Full" in place of the seat total, and "Live now" as today.

**Shop:** shown as a reef. Drawn creatures replace the emoji (other items keep their emoji), frames are previewed around a name, and an item you cannot afford says how many more points it needs.

**Booking:** after confirming, the boat drops into the water and Gió cheers, once.

**Points:** when the balance has grown since this browser last saw it, pearls fall into it.

**Finished class:** someone who was in the room sees a sea animal and "You spoke today" above the memo.

**Video room:** the strip, a clearer arrangement of chat and tutor controls beside the video on wide screens, and a small wave when a hand goes up. What the controls do stays.

Also: My classes and the class page get the same cards and drawings; the home page's first view gets the sea.

## Order

1. By 17/12: time of day, Gió, strip and footer, booking moment, shop, class list. Check phone and desktop, light and dark. 18/12: publish (with permission), retake screenshots, submit.
2. 19–25/12: video room, points, finished class, My classes, class page, home first view.

Anything not solid by the 17th is left out of the submission.

## Constraints

- Read `node_modules/next/dist/docs/` before coding (Next.js 16.5.1).
- `npm test`, `npm run lint`, `npm run build` pass after each step. `npm test` erases the local database.
- Work stays on `feature-branch`. Publishing needs the owner's permission.
- All art is our own.

## Left to the builder

Drawings, timings, spacing, which animal stands for which language.
