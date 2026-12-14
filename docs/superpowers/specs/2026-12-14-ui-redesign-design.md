# UI/UX redesign: design

2026-12-14

## Intent

TalkBuddyNTU competes in the NTU IT faculty software competition: submit by **2026-12-18**, first round 2026-12-20, live final 2026-12-26. Judges have NTU accounts. Design and UX are 15 of 100 points; completeness and stability are 25. The owner wants it to look and feel as good as possible: identity, colour, motion, feedback, feeling, and pages that say what it is, why it exists and how to reach us.

## Goals

- One recognisable identity (Ocean) on every screen, in light and dark.
- A public home page that makes sense to someone who has never heard of the app.
- Comfortable on a phone.
- Every action visibly does something.

## Non-goals

- No new features, database changes or changes to what any action does.
- No public list of classes for visitors.
- Moving the Google button onto the site (row 62) waits until after the competition.
- No translation of the app; only the home page is in two languages.

## Anti-goals

- A screen that looks good but no longer works.
- Motion that delays a task or ignores the "reduce motion" setting.
- Looking like an official university product. The university has not approved it.

## Constraints

- Next.js 16.5.1 and React 19: read `node_modules/next/dist/docs/` before coding.
- Server actions, access checks and `src/lib` stay as they are. Forms keep `action={...}`.
- `npm test`, `npm run lint` and `npm run build` pass after each step.
- Work stays on `feature-branch`. Publishing needs the owner's permission each time.

## Approaches

| | What | Trade-off | Outcome |
|---|---|---|---|
| A | Own theme in hand-written CSS | Little risk, less polished | Recommended, not chosen |
| B | Tailwind, shadcn/ui, animation library | Polished parts; every screen rewritten, more risk | **Chosen by the owner** |
| C | Home page, logo and colours only | Fast; inside stays plain | Not chosen |

## The design

**Tools:** Tailwind v4, shadcn/ui, lucide icons, `next-themes` (light/dark switch, follows the device at first), `motion` (home page only; small effects elsewhere use CSS).

**Colours:** navy `#0b2a42` (text), teal `#0e7c86` (main), aqua `#7fd1d8` (highlights), coral `#ff7a59` (the one main action on a screen), pale sea `#f2f9fb` (background). Dark mode uses deep navy backgrounds. Text must stay readable: coral buttons use navy text, not white, wherever white fails the contrast check.

**Logo:** a speech bubble with a wave and a coral dot, drawn as SVG; also the browser tab icon.

**Header:** logo, then Classes, My classes, Shop, Tutoring; the admin pages under one "Admin" menu (Items and Points for owners only); Warnings when the person has any; "Classes" replaces the word "Meetings" on screen, addresses stay; theme switch, name and Sign out on the right. On a phone, a slide-out menu. Signed out: logo, About, Contact, Sign in.

**Footer (every page):** purpose line, About, Contact, Privacy.

**Home page** (`/`, signed out; signed-in people still go to the class list):

```
[logo]                         About · Contact · [Sign in]
 Dive in. Start speaking.                    (floating bubbles)
 Small live classes with tutors at Nha Trang University.
 [Sign in with NTU Google]
 How it works:  1 Book a seat  2 Join the live room  3 Earn points
 Why it exists: the problem, the purpose, the vision
 Contact
```

An EN/VI switch changes the home page text. `/login` stays and gets the same look; arriving signed out no longer shows a red "Please sign in".

**Words (draft, owner edits):**
- Purpose: "Every NTU student deserves a friendly place to practise speaking out loud."
- Vision: "A campus where no student is afraid to speak."
- About: a student-built project from Nha Trang University.
- Contact: the address already on the privacy page.

**Screens:**
- Class list: cards with language, level, time, tutor and seats, in place of the table.
- Class page: header card with the main action; students, edit, cancel, notes and safety in separate sections. Destructive actions look different and sit last.
- New class form, my classes, shop, tutoring, report, appeal, privacy, admin: the same cards, fields and tables; tables scroll sideways on a phone.
- Video room: the video service's theme recoloured to Ocean; its controls stay.

**Feedback and motion:** buttons show a spinner and are disabled while working; errors and successes appear as clear banners; cards lift on hover; pages fade in; empty lists show a friendly drawing and a next step; loading and "not found" pages match.

## Order

1. Setup, colours, logo, header, footer. A base style for plain headings, tables, fields and buttons comes with this, so screens not yet redone still look right.
2. Home and sign-in.
3. Class list, class page, my classes, shop.
4. **17/12:** browser walkthrough on phone and desktop widths, light and dark. **18/12:** publish (with permission) and submit.
5. **19–25/12:** tutoring, report, appeal, admin, video room, demo data, rehearsal.

If step 3 is not solid by the 17th, submit what is, and leave the rest for step 5.

## Left to the builder

Spacing, type sizes, icon choices, exact animation timing, component layout.
