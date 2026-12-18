# Seven new sea animals in the home hero (short design)

Update 2026-12-18 (owner): the look is redrawn to match the owner's reference picture (soft shaded bodies, big shiny eyes, light bellies); a great white shark with a neutral mouth (no smile, no teeth); the lobster became a shrimp. Colours are baked into each drawing (gradients), so the `colour` prop of the first version is gone.

Status: awaiting the owner's approval (2026-12-18).

## Intent and why
The water under the waves in the home hero looks empty (two small plain fish and plants). Add seven newly drawn animals so the scene feels as alive as the sky with its rising greetings.

## Goals
- Seven new animals, drawn in the scene's own flat style (one fill colour, a tiny dark eye, like the existing `Fish` in `ocean-scene.tsx`).
- They live in more than one place: in the water, at the surface, and on the sand (owner: "both").
- Light and dark themes both read well.

## Non-goals
- No tapping, speech or labels. No change to the rising greetings, the seagull, the boat or the existing plants and two fish.
- The six animals in `animals.tsx` (used on the class pages) are not touched and not reused.

## Constraints
- Motion only where the page already allows it (`prefers-reduced-motion: no-preference`); otherwise each animal rests at a fixed spot and is still visible.
- Decoration: `aria-hidden`, `pointer-events-none`.
- No server work, no images or new dependencies: inline SVG and CSS only.

## Approaches
- **A. Reuse the six existing drawings.** Smallest change, but the owner asked for new animals.
- **B. Draw new animals (chosen by the owner, seven of them).** Fresh look, most work; the drawings are Claude's judgment and the owner will review them.
- **C. Mix of new small animals and the existing big ones.** Fewer drawings, but two styles side by side.

## Design (Claude's calls; the owner can change any)
Seven animals and where each lives:

| Animal | Place | Movement |
|---|---|---|
| Jellyfish | water, mid-depth | drifts up and down slowly, pulsing |
| Seahorse | water, near the plants | bobs in place |
| Pufferfish | water, shallow | swims across, slow |
| Manta ray | water, deeper | glides across, slowest |
| Shark (big, great white) | water, deepest | patrols across the full width; the biggest animal in the scene, about as long as the headline is wide on desktop (about 18rem) and about 8rem on a phone, neutral mouth, no smile, no teeth |
| Sea otter | surface, floating on its back at the wave line | rocks with the waves |
| Shrimp (was lobster) | sand | walks a short way and back |

- `src/components/hero-animals.tsx`: seven small SVG components (`Jellyfish`, `Seahorse`, `Pufferfish`, `Manta`, `Shark`, `Otter`, `Shrimp`), each taking `className`, plus one `HeroAnimals` component that places and animates them.
- `src/app/globals.css`: the few keyframes the table needs, reusing `sea-drift`, `sea-bob` and `sea-float` where they already fit.
- `hero.tsx`: one line to render `<HeroAnimals />` in the water strip, behind the plants.
- Phone screens: show only four of the seven (shark, jellyfish, otter, shrimp) so the small strip is not crowded.
- Check: look at it in the browser in light and dark, on a wide and a phone-sized window, and with reduced motion on. A small test is not useful for drawings.
- `docs/decisions.md`: one new row.

## Left to the builder
Exact sizes, colours, speeds and spacing; the drawings themselves. The owner reviews them in the browser and asks for changes.
