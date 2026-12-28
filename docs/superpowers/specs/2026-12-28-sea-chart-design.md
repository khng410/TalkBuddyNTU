# Sea chart on My classes

Status: shape chosen by the owner on 2026-12-28 (option B, "sea chart"). **This brief is not approved yet; no code is written.**
Second of the three student dashboard releases: Gió's letter (live), the sea chart, the living reef.

## Job
A student sees where they have been, then picks where to go next, mostly on a phone. It shows progress and never grades. Mode: Operate, inside the site's existing look (`DESIGN.md`); no new visual world.

## Layout
Under Gió's letter on My classes, above the search and the list.

```
Your sea chart
Levels are the class's level, not a grade for you.

          A1    A2    B1    B2    C1    C2
English
|coast   (o)1  (OO)4 (o)2~boat  .     .     .
French
|coast    .     .     .    (o)1   .    [flag]
Korean    a new coast
|coast    .     .     .    [ring] .     .

(o) been here   [flag] booked   [ring] open class
7 more classes have no language or level
```

Phone: the language name sits above its row. Computer: names move to the left and the chart fills the page width.

## Look
- Woodblock sea: flat colours, one ink outline, fish-scale waves; darker from A1 out to C2; a night version.
- Islands grow at 1, 2, 4 and 8 classes: sand, palm, umbrella, hut. The number is always written.
- Only the boat moves, rocking at the latest class; still under reduced motion.

## Taps
| Tap | Result |
|---|---|
| Island | The list shows only those classes, with "Show all", and a link if that level has an open class |
| Flag | The booked class |
| Ring | The class finder, set to that language and level (`/meetings?language=&level=` exists) |

## Rules
- Islands: finished classes the person attended as a student. Classes they taught do not count.
- Rings: classes with a free seat, not booked and not taught by them.
- Coasts: languages tried or booked, plus one new language if it has an open class.
- "EN" counts as English. Classes with no known language or level ("NA", from old tests) go in the line under the chart.
- No chart for new students (the storm bottle stays) or people who only teach.
- Every island, flag and ring is a real link, at least 44 px, usable by keyboard and screen reader; fits 320 px.

## Left out
Dragging and zooming, comparing students, points, AI, database changes.

## Found in the code
- `myMeetings` (`src/lib/memo.ts`) returns no level and mixes taught with attended classes; the chart needs both told apart.
- `listOpenMeetings`, `bookedIds`, `seatsTaken` (`src/lib/meetings.ts`), `LANGUAGES`, `LEVELS` (`src/lib/tutor-options.ts`), `Island` (`src/components/island.tsx`) and `Boat` (`src/components/voyage.tsx`) can be reused.

## Next
The owner approves or changes this brief. Then: read Impeccable's `craft-floor.md`, build on branch `sea-chart`, test, and show phone and computer screenshots in light and dark before any push.
