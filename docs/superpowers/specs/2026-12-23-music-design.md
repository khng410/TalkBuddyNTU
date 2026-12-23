# Music: the sea plays along

## Context
Music is the next planned release (decision 292): songs by Kevin MacLeod, credit shown, off until the person presses play. A plain player could belong to any site, so the owner asked for something more impressive: **press play and the sea of Nha Trang answers.** It should be obvious within seconds in a demo, help shy learners relax, and never be heard in a class or over a speaking recording.

**Decided by the owner (2026-12-23)**
- The sea moves with the music, and Gió listens in headphones. Not chosen: a seashell record player, a full-screen listening view.
- 8 genres from incompetech.com with 3 to 5 songs each, instead of the 20 songs in decision 292: Classical, Contemporary, Jazz, Latin, Electronica, Pop, Reggae, World.
- The page picks the music (World, all koto, on Events and the Wheel; Contemporary elsewhere) until the person picks a genre. Then that genre stays on every page. "Match the page" brings the first way back.
- A ♪ button in the header opens a panel. All songs are free for everyone.
- Files live in Vercel Blob (10 GB a month free, separate from the site's traffic). Not chosen: Git, Supabase.

**My calls, to correct if wrong**
- Signed-in people only. It saves traffic, and the signed-out header is already full.
- Entering a class room or starting a recording pauses the music. It does not restart by itself.
- With "Match the page", going between a sea page and a print page while music plays starts a song from the other genre. Between two sea pages nothing changes.
- Choosing a genre while music plays starts it at once; while paused, it only changes the list. The choice is remembered on the device.
- Left out: shuffle, repeat, a progress bar, a Settings row, an admin page for songs.

## What people see

**Everywhere:** the ♪ button is a small porthole. While music plays, water rises and falls inside it.

**Under the header:** the two waves swell with the music, and Gió flies in headphones with small notes rising from her. At night she sleeps in her nest with the headphones on.

**Events and Wheel:** the print sea, which already rises with a voice, rises with the song: higher waves, leaping koi.

**The panel:**
```
 +--------------------------------+
 |   ☀            ♪  Gió (headphones)
 |  Clear Waters                  |   a live sea, moving with the song;
 |  Kevin MacLeod                 |   tap the water for rings
 | ~~~~~~~^~~~~~~~~~^~~~~~~~~~~~~~ |
 |      [⏮]    ( ▶ )    [⏭]       |
 +--------------------------------+
   Volume  -----o------
   Genre  [ Match the page        v ]
     Morning
   ♪ Clear Waters
     Windswept
     Summer Day
   Music by Kevin MacLeod (incompetech.com), licensed
   under Creative Commons: By Attribution 4.0. Files
   made smaller and evened in volume.
```
- The genre is a native select: 9 choices fit a phone without a long panel. The list shows that genre's 4 songs.
- By day, sunset and night it takes the sea's own colours. Opened on Events or the Wheel it takes the print inks, as the share dialog already does.
- Text sits on the sky at 4.5:1 or better, 44px targets, no coral, no glow.
- **Reduce motion:** the music plays, everything stays still, and the button and song list still show what is playing.
- Loading: spinner in the play button. A failed file or a used-up monthly limit: "Music is not available right now", once, without trying every song.
- iPhone does not let a website change the volume, so the slider is hidden where it has no effect.

## How the sea follows the song
Each song's loudness is **measured in advance**, 10 times a second, and saved as a small file (about 60 KB for all songs before compression, loaded on the first play). The sea reads the value for the current second. Not chosen: listening live in the browser (`AudioContext`), because Safari on iPhone has a record of bugs that leave it silent after a screen lock. This way the sound is a plain `<audio>`, and the picture can never break it.

## Songs (shortlist; the owner listens and swaps)
| Genre | Songs |
|---|---|
| Classical | Gymnopedie No. 1, Prelude in C (BWV 846), Cello Suite #1 in G - Prelude, Canon in D for Two Harps |
| Contemporary (sea pages) | Morning, Clear Waters, Windswept, Summer Day |
| Jazz | Night in Venice, Cool Vibes, Backbay Lounge, Lobby Time |
| Latin | BossaBossa, Cuban Sandwich, Laid Back Guitars, Del Rio Bravo |
| Electronica | Airship Serenity, Eternity, Digital Lemonade, Kawai Kitsune |
| Pop | Sunshine, Clear Air, Life of Riley, Somewhere Sunny (ver 2) |
| Reggae | Maccary Bay, Montego, Thief in the Night, Stealth Groover |
| World (Events and Wheel) | Senbazuru, Ishikari Lore, Finding Movement, Ripples |

32 songs, 4 a genre, about 104 minutes. All are filed under these genres on incompetech.com. I chose them from his written descriptions (calm or bright, no voices listed), not by listening. A genre repeats after 10 to 15 minutes.

## Steps

**0. Base.** `git fetch`, branch `music` from `origin/main` (`2a83234`). Save this plan as `docs/superpowers/specs/2026-12-23-music-design.md`. Read the relevant guides in `node_modules/next/dist/docs/` and Impeccable's `craft-floor.md` before UI edits.

**1. See it first.** Build the header strip and the panel locally with two songs and show the owner. Continue only when they like how it moves.

**2. Files.** After the owner approves the list:
- Download the MP3s into the scratchpad; check on each song's page that it is CC BY 4.0.
- `scripts/songs.mjs`: decode with macOS `afconvert`, even out the volume without clipping, write 96 kbps `.m4a`, and write `src/lib/song-levels.json` (each song scaled to its own range, so a quiet piano moves the sea too). Kept in the repository for when songs change.
- The owner creates a **public** Blob store in the Vercel dashboard and drags the files in; no token leaves the dashboard. I check every address, including part requests (`206`), which Safari needs. 88 MB in all, roughly 3,600 plays a month.

**3. `src/lib/songs.ts` (test first).** The songs by genre, the store's public address, `genreFor(path, chosen)` (`null` in a class room, else the chosen genre, else World on `/events` and `/wheel` and Contemporary on the rest) and `levelAt(levels, seconds)`. `tests/songs.test.ts`: the paths (`/meetings/<id>` and `/admin/events` get Contemporary), a chosen genre wins everywhere but the room, an unknown saved genre counts as none, 3 to 5 songs a genre, no file twice, every song has levels, and times before, inside and past the end.

**4. `src/components/music.tsx`.**
- `MusicButton`: a rendered `<audio preload="none">` outside the panel, so closing the panel does not stop it; the root layout keeps it alive between pages. The panel is `Popover` from the installed `radix-ui`.
- State comes from the audio element's own events. First play picks a random song in the genre; a finished song leads to the next.
- `musicLevel()`: the loudness now, 0 when paused or `isStill()`.
- `hush()`: a window event that pauses, same pattern as `components/muted.ts`.
- Volume starts at 40%. Volume and genre are kept in `localStorage`.

**5. The sea.**
- `ink-sea.tsx`: use the larger of its present level and `musicLevel()`. The panel reuses this canvas with the site's sea colours.
- `sea-strip.tsx`: a small client part sets `--beat` on the strip only (not on `<html>`, which would restyle the whole page), about 30 times a second, only while playing and on screen. The waves use it through `scale`, so their present drift is untouched.
- `gull.tsx`: a `headphones` prop for sitting, flying and sleeping, beside `shades`.

**6. Connect it.**
- `header.tsx`: `MusicButton` beside `ThemeToggle`. Signed-in people never see EN/VI (home sends them to Classes), so it fits at 320px as it is.
- `challenge-card.tsx`: `hush()` before asking for the microphone and when the recording is played back.

**7. Words.** `DESIGN.md`, README, privacy page (volume and genre stay in the browser), `docs/decisions.md` from row 320.

## Verification
- `npm run lint`, `npx tsc --noEmit` and `npm run build` side by side, then the full `npm test` on its own. It wipes the local database, so re-seed items afterwards.
- In a browser at 320, 390 and 1280px, light, sunset and dark:
  - Nothing loads from Blob before play is pressed.
  - Waves visibly rise in loud parts, settle in quiet ones, and rest when paused.
  - Matching the page: music carries on from Classes to Shop, changes on Events, and changes back. With Jazz chosen: it carries on through all of them, also after a reload and a new play.
  - It stops on entering a room (also with the back button), before a recording, on its playback, and on signing out.
  - Reduce motion stops all of the movement at once and leaves the sound.
  - A blocked file shows the message once. Keyboard, focus and Escape work. Volume and genre survive a reload.
  - A performance recording while playing shows no dropped scrolling at phone size with a slowed processor.
- Only the owner can check: a real iPhone (song changes between pages, screen lock, hidden slider) and how the songs sound together.

## Going live (only with the owner's yes)
No database change. The files must be in Blob first. Then push, open the PR, the owner merges, and I check the deploy and one song on the live site.
