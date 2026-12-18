# Rising greetings in the home sky (short design)

Status: awaiting the owner's approval (2026-12-18).

## Intent and why
Give the home page the feeling of many languages. Visitors see greetings from about 100 languages rise into the sky, one bubble at a time. They are not meant to teach words (owner's answer: "just the feeling of many languages").

## Goals
- About 100 greetings, one per language, each in its own bubble that rises through the sky and fades out.
- A different mix on every visit, never crowded: at most 8 bubbles at once.
- The five existing bubbles stay exactly as they are.

## Non-goals
- No tapping, no speech (removed earlier on the owner's request), no language labels, no translations.
- No server work, no database, no API: everything runs in the visitor's browser.

## Constraints
- Reduced motion: if the visitor asked for it, nothing rises.
- Hidden tab: no new bubbles are made while the tab is hidden.
- Decoration only: `aria-hidden`, not clickable, not in the tab order.

## Approaches
- **A. Pure CSS.** 100 always-present bubbles with fixed delays. No JavaScript, but the loop is the same for everyone and 100 animated elements always exist.
- **B. A small timer (chosen by the owner).** Release one random greeting about every 1.2 s, let it rise, remove it when it ends. About 6 to 8 elements at once, different every visit. The server-rendered page starts with an empty sky, which is fine because the five bubbles are already there.
- **C. Cycle the text of the five bubbles.** Smallest change, but it does not feel like 100 words flying.

Neither A nor B adds any server load, however many visitors there are.

## Design (claude's calls; the owner can change any)
- `src/components/greetings.ts`: the list of 100 greetings (plain strings, one per language, no repeats).
- `src/components/sky-words.tsx` (client): a timer in an effect. Each tick, if there are fewer than 8 bubbles and the tab is visible, add one with a random unused greeting, a random horizontal place and one of the existing bubble colour sets. It removes the bubble when its animation ends.
- `src/app/globals.css`: one keyframe `sea-rise` (fade in, travel up the sky, fade out, about 7 s), used only when motion is allowed.
- `hero.tsx`: render `<SkyWords />` inside the existing greetings box, behind the five bubbles, with `pointer-events-none`.
- Test: one small vitest that the list has 100 unique, non-empty entries.
- `docs/decisions.md`: one new row with this decision and why.

## Left to the builder
Exact timing, spacing and which colour goes with which greeting; the final choice of the 100 languages (I will write them and the owner should skim them for mistakes).
