---
name: TalkBuddyNTU
description: A friendly sea where shy learners start speaking.
colors:
  lagoon-teal: "#0b6e77"
  on-teal: "#ffffff"
  coral: "#ff7a59"
  on-coral: "#0b2a42"
  shallow-aqua: "#7fd1d8"
  deep-navy: "#0b2a42"
  pale-sea: "#f2f9fb"
  card: "#ffffff"
  foam: "#dff3f6"
  mist: "#e6f3f6"
  hover-aqua: "#d3eef2"
  slate-tide: "#45606f"
  signal-red: "#b42318"
  shoreline: "#cfe3e9"
  field-line: "#b4d0d9"
  focus-teal: "#0e7c86"
  night-background: "#071826"
  night-foreground: "#e8f4f7"
  night-card: "#0d2437"
  night-primary: "#7fd1d8"
  night-on-primary: "#06202b"
  night-foam: "#12324a"
  night-hover: "#17405a"
  night-coral: "#ff8f73"
  night-slate: "#a9c5d1"
  night-signal: "#ff9b8f"
  night-shoreline: "#1e4257"
  night-field-line: "#2d5973"
  washi: "#e9dcc0"
  sumi-ink: "#1d1a17"
  indigo: "#173a63"
  vermilion: "#a8321b"
  on-vermilion: "#f4ead3"
typography:
  display:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "50px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
  subtitle:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  print-line:
    fontFamily: "Shippori Mincho B1, serif"
    fontSize: "clamp(1.9rem, 8vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 1.16
rounded:
  sm: "8.4px"
  md: "11.2px"
  lg: "14px"
  xl: "19.6px"
  2xl: "25.2px"
  3xl: "30.8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.lagoon-teal}"
    textColor: "{colors.on-teal}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "40px"
  button-cta:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.on-coral}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "40px"
  button-quiet:
    backgroundColor: "{colors.pale-sea}"
    textColor: "{colors.deep-navy}"
    rounded: "{rounded.lg}"
    padding: "0 16px"
    height: "40px"
  button-quiet-hover:
    backgroundColor: "{colors.mist}"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.deep-navy}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
    height: "40px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.deep-navy}"
    rounded: "{rounded.2xl}"
    padding: "20px"
  nav-pill-current:
    backgroundColor: "{colors.foam}"
    textColor: "{colors.lagoon-teal}"
    rounded: "{rounded.full}"
    padding: "6px 12px"
  print-button:
    backgroundColor: "{colors.vermilion}"
    textColor: "{colors.on-vermilion}"
    rounded: "{rounded.full}"
    padding: "6px 20px"
    height: "44px"
---

# Design System: TalkBuddyNTU

## Overview

**Creative North Star: "The Friendly Shore"**

Every screen stands on the same shore in Nha Trang. The sea, its weather and Gió the seagull give a nervous learner somewhere kind to be, and the work itself (book a seat, join a class, spend points) sits on calm white cards in front of it. The scene is lively; the task is plain.

The scenery is drawn like a woodblock print: flat colour, one ink outline, fish-scale waves. It follows the hour in Nha Trang (dawn, day, sunset, night), and dark mode is the same shore at night, not an inverted page. Events and the Lucky wheel are the two rooms with their own look: an old Japanese sea print in washi, indigo and vermilion.

The site must read as a student project with its own character, never as an official university product.

**Key Characteristics:**
- Teal for the everyday action, coral for the one that matters most.
- White or deep-navy cards floating over a living sea.
- One rounded, Vietnamese-ready typeface in heavy headings and plain body text.
- Movement that is decoration only, and stops completely when asked.
- Short, plain words, in Vietnamese and in English, for people who are still learning the second.

## Colors

Clear seawater with one warm accent: teal and aqua carry the interface, coral is rare, navy does the reading. Tokens are CSS variables in `src/app/globals.css` (`:root` and `.dark`); use the variable, never the hex.

### Primary
- **Lagoon Teal** (#0b6e77; at night Shallow Aqua #7fd1d8), `--primary`: normal buttons, links, the current page in the menu, ticked boxes.

### Secondary
- **Coral** (#ff7a59; at night #ff8f73), `--cta`: the main invitation on a page, such as signing in, buying or spinning. Its text is always Deep Navy (#0b2a42), never white.

### Tertiary
- **Print set**, scoped to `.ink` on Events and the Lucky wheel, and used in the picture of a shared win: Washi (#e9dcc0) paper, Sumi Ink (#1d1a17) text, Indigo (#173a63) for what has been spoken, Vermilion (#a8321b) for seals and buttons. At night the paper turns indigo and the ink turns cream.
- **Rarity set**, for shop items and the wheel: normal slate, rare sky blue, epic purple, legendary amber, mythic rose to indigo. Defined in `src/components/shop-tile.tsx`.

### Neutral
- **Pale Sea** (#f2f9fb), `--background`, and **Card** (#ffffff), `--card`: the page and what sits on it.
- **Deep Navy** (#0b2a42), `--foreground`: headings and body text.
- **Slate Tide** (#45606f), `--muted-foreground`: helper text only.
- **Foam** (#dff3f6), **Mist** (#e6f3f6) and **Hover Aqua** (#d3eef2): quiet fills, tracks and hover.
- **Shoreline** (#cfe3e9) and **Field Line** (#b4d0d9): card borders and input borders.
- **Signal Red** (#b42318; at night #ff9b8f), `--destructive`: errors and actions that remove something, as text on a 10% tint.

### Named Rules
**The One Coral Rule.** One kind of coral action per view. If two different actions are coral, one of them is wrong.

**The Rarity Is Sacred Rule.** The five rarity colours mean rarity and nothing else. Never borrow them to decorate.

**The Readable Sea Rule.** Text keeps at least 4.5:1 in both themes and at every hour of the sky. `tests/theme.test.ts` fails when a token breaks this.

## Typography

**Display and Body Font:** Be Vietnam Pro (400 to 800), with system-ui. Round, friendly and drawn for Vietnamese accents.
**Print Font:** Shippori Mincho B1 (500, 700, 800) in English and Noto Serif JP in Vietnamese, because Shippori has no Vietnamese letters; on Events and the Lucky wheel only.

### Hierarchy
- **Display** (800, 26px on a small phone to 50px on a laptop, tight line-height): the home headline only.
- **Headline** (800, 1.875rem, -0.025em): the page title, one `h1` per page.
- **Title** (700, 1.25rem): sections and cards.
- **Subtitle** (600, 1.125rem): groups inside a section.
- **Body** (400, 1rem, 1.5): text and form fields, at most about 65 characters a line (`max-w-prose`).
- **Label** (500 to 600, 0.875rem): buttons, field labels, helper text. The smallest text is 0.75rem, for tags and the phone bar.
- **Print Line** (800, clamp 1.9rem to 2.6rem, 1.16): the challenge sentence on Events.

### Named Rules
**The Plain Elements Rule.** `h1`, `h2`, `p`, `label`, `input` and `table` are styled in the base layer. Write the plain element first; add classes only for a real difference.

**The Learner's English Rule.** Short words, short sentences. A button names its action ("Link a personal Google account"), and an error says what to do next. The Vietnamese says the same as shortly, to a friend ("bạn"); labels must fit in both, so check the header, the tab bar and the chips at 320 and 1024 px.

## Layout

One centred column, at most 64rem wide (`max-w-5xl`) with 16px sides and 24px above and below. Settings is narrower (48rem); long reading and form text stop at `max-w-prose` or `max-w-xl`.

- **Rhythm:** 8px and 12px inside a group, 20px card padding, 24px to 32px between sections.
- **Breakpoints:** 640px (`sm`) puts controls beside their label, 768px (`md`) splits big scenes, 1024px (`lg`) swaps the phone bar for the desktop menu, 1280px (`xl`) shows the person's name.
- **Phone first:** a five-tab bar sits at the bottom below 1024px, and the rest is in the slide-out menu. Nothing scrolls sideways at 320px; wide tables scroll in their own box (`.table-box`).
- **Lists of cards:** two columns on a phone, up to four on a laptop for shop items.

### Named Rules
**The Quiet Forms Rule.** Pages for filling in or managing (settings, report, appeal, tutor, new class, admin) drop the bottom reef. Play pages keep it, except My classes, which has the student's own word reef.

## Elevation & Depth

Cards float a little above the water: a thin Shoreline border with a small, soft, downward shadow. The header is a translucent card (85%) with blur, because the sea scrolls beneath it.

### Shadow Vocabulary
- **Resting** (`0 1px 2px 0 rgb(0 0 0 / 0.05)`): list rows and grouped settings.
- **Card** (`0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)`): cards and shop items.
- **Floating** (`0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): speech bubbles, notices, back to top.

### Named Rules
**The Light Belongs to the Scene Rule.** Glows are for the sun, stars, fire and rare items. An ordinary control never glows.

## Shapes

Soft and pebble-like. The base radius is 14px (`--radius`), and the others are multiples of it.

- **Controls** (buttons, inputs, notices): 14px.
- **Cards:** 25px. **Large scenes:** 31px.
- **Pills and circles:** menu links, tags, the main sign-in button, avatars, seals.
- **Scenery:** flat SVG shapes with one ink outline, `.seigaiha` fish-scale waves and `.wave-cut` edges. Interface icons come from `lucide-react`, 16px to 20px; pearls and lucky points use `PearlIcon` and `LuckyIcon`.

## Components

### Buttons
Friendly and clear about what happens. Use `SubmitButton` in forms (`main`, `cta`, `quiet`, `danger`) and `Button` elsewhere.
- **Shape:** 14px corners, 40px high, 44px on touch screens. The home sign-in button is a pill.
- **Primary:** Lagoon Teal with white text. **CTA:** Coral with Deep Navy bold text. **Quiet:** outline. **Danger:** Signal Red text on its tint.
- **States:** hover lifts 2px and softens the fill; pressing moves 1px down; focus shows a 3px ring; disabled is 50%; sending shows a spinner in the button that was pressed.
- **Confirming:** anything that spends points or cannot be undone asks first, through the `confirm` prop.

### Chips
- **Rarity tag** (`RarityTag`): small uppercase pill in the rarity's colour.
- **Badge:** quiet pill for a state, such as "Yours".
- **Print chip** (`.ink-chip`): Events only, 44px, fills with indigo when chosen.

### Cards / Containers
- White (night: #0d2437), 25px corners, thin border, Card shadow, 20px padding. Never a card inside a card.
- **Grouped rows** (Settings): one card per group, rows split by a thin line, text on the left and control on the right, stacked on a phone.
- **Empty lists** (`Empty`): dashed border, Gió waiting, one next step.

### Inputs / Fields
- Card fill, Field Line border, 14px corners, 40px high (44px on touch), a 3px ring on focus. Native `select`, checkbox and radio, in teal.
- **Choice of a few** (Light / Dark / System): radios drawn as one track in Mist, with the chosen part as a small card.
- **Errors:** `ErrorBanner` at the top of the page, and forms keep what was typed.

### Navigation
- **Desktop:** pill links; the current page has a Foam fill and teal text; admin pages share one menu.
- **Phone:** the bottom bar (icon and word, current one in teal) and a slide-out menu.
- A small red dot marks something waiting, always with words for screen readers.

### Gió and the sea (signature)
Gió the seagull guides, waits in empty lists and answers a tap. The sea strip sits under the header on signed-in pages, the reef at the foot of play pages. Both are decoration: hidden from screen readers unless they can be tapped, and never the only way to learn something.

### Music (signature)
The ♪ button in the header is a porthole: while music plays, water rises and falls in it. Its panel (`music.tsx`) opens on a live sea with the song's name, Gió in headphones and three round buttons; volume, genre and the songs follow below. It uses the hour's sea colours, and the print inks on Events and the Wheel. To let a scene move with the music, put `SeaBeat` in it and mark elements with `data-swell` or `data-lift` (`beat.ts`). Gió's headphones and the notes show only while music plays. Nothing here glows, and under Reduce motion only the sound goes on.

### The print (signature, Events and the Lucky wheel)
Everything sits inside `.ink`: washi paper, one large round vermilion button and a canvas sea (`InkSea`). The header sea and the reef are hidden there. Events adds a vertical title slip and round day seals, and its sea answers the voice.

The Lucky wheel adds `.ink-theme`, which maps the site's own colour variables to the inks, so shared cards and buttons fit without changes. Its wheel is a paper umbrella with a crest for each rarity; a jade dragon rests behind it and flies up into the sky on each spin, through a rainstorm in dark mode. The dragon is for the wheel only. A new epic, legendary or mythic item opens a full-screen celebration (`celebration.tsx`) with fireworks and all the animals.

The picture of a shared win (`src/lib/win-picture.tsx`) is a print too: the prize on a round plate in its rarity's ink, on washi above three rows of fish-scale waves. It is drawn on the server, tall for apps and wide for link previews, always by day. The page around it (`/win/<id>`) and the share dialog keep the site's own look; opened from a print page, the dialog takes that page's inks.

## Do's and Don'ts

### Do:
- **Do** use the colour variables, so light, dark and the hour of the sea keep working.
- **Do** check every animation against Reduce motion: use `useStill()` or `isStill()` from `src/components/still.tsx` in scripts, and keep the finished state visible without movement.
- **Do** keep touch targets at 44px and test at 320px, 390px and 1280px.
- **Do** say it in words too when colour, an icon or Gió carries a meaning.
- **Do** give every action an answer: a spinner, a "Done", a new state or a clear error.

### Don't:
- **Don't** make it look like an official university site; the university has not approved it.
- **Don't** let movement delay or hide a task, a result, a price or the odds.
- **Don't** pause an entrance animation to stop movement; it can freeze while still invisible. End it instead.
- **Don't** use the print colours or the print fonts outside Events, the Lucky wheel and the picture of a shared win. That picture takes the colours only; its words are in Be Vietnam Pro.
- **Don't** put white text on coral, or a glow on an ordinary control.
- **Don't** add a new font, icon set or animation library.
