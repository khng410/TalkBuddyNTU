# Lucky wheel as an old Japanese sea print

**Why:** the owner wants a new look for the wheel: old Japanese style plus the sea. Events already has that look.

**Approaches shown in a clickable preview:** A, a wheel under a great wave (most sea; the wave covers part of the wheel). B, a paper umbrella (most unusual, whole wheel visible). C, the ship's helm in ink (closest to the old one). **The owner picked B**, with an eastern dragon in Gió's place that flies over on each spin, and more sea animals.

**What it is**
- The whole page is on the print's paper: title, balances, wheel, chances, Lucky shop. Same words, rules, odds and actions as before.
- The wheel is a wagasa with ten panels in flat rarity colours, each with its rarity's crest. The crests repeat in the chances table.
- The dragon rests wound behind the umbrella. On a spin it circles once behind the wheel, climbs into the sky and out of sight, and is back at rest before the prize shows (changed by the owner after seeing it fly over the face).
- In dark mode a spin brings storm clouds, heavy rain and lightning: no sound, one bolt a second at most, none under Reduce motion.
- The sea is the Events sea, rough while the wheel turns, with the home page's woodblock animals. Better prizes bring bigger visitors.
- A new epic, legendary or mythic item opens a celebration over the page: fireworks, the prize, all the sea animals jumping, and a Continue button. With Reduce motion the fireworks stand open and the animals hold still.
- With Reduce motion the dragon and sea hold still and the prize shows at once.

**Must not happen:** anything covering the prize, the pointer at rest, the price or the odds; the picture deciding a result; a change to how Events looks.

**Parts:** `dragon.tsx`, `storm.tsx`, `umbrella.tsx`, `wheel-sea.tsx`, `wheel.tsx` in `src/components`; `.ink-theme` in `globals.css`; the font in `src/app/print-font.ts`.
