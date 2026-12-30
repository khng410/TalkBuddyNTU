# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Foreign-language students at Nha Trang University (NTU), mostly on phones and laptops, practising speaking in small online classes (one approved tutor, 3-7 students, 30-60 minutes). Secondary: NTU students who are approved tutors (they hold a separate point balance and a tutor shop), and owners/moderators who run the site. Inferred from README and specs: NTU accounts only (`@ntu.edu.vn`, Google sign-in), judges in the NTU IT faculty software competition have NTU accounts.

## Product Purpose
TalkBuddyNTU books seats, takes attendance from the video server, awards points for classes that count, and lets people spend points in a shop. It exists to make shy learners speak ("Be brave. Start speaking."). The lucky wheel (added 2026-12-18) gives points a use and rare items something to chase, so people keep attending classes. Points are not money and nothing real is won.

## Positioning
A university-run-feeling but unofficial, free practice space with its own character (the seagull Gió, the Nha Trang sea) rather than a generic LMS. Points come only from attendance verified by the video server, never from the browser.

## Operating Context
Used between and after classes, often on a phone. Points are earned slowly (10 per class for a student, 20 for a tutor, at most 2 counted classes a day), so a 200-point spin is a deliberate choice, not a casual click. Two shops (student, tutor) with separate point balances and separate lucky points.

## Capabilities and Constraints
- Wheel: server decides the prize in one database function; the page only animates a result already recorded. Rarities: normal, rare, epic, legendary, mythic; odds are shown openly and editable by an owner.
- Duplicate prize gives extra lucky points (no refund); every spin gives 1 lucky point; lucky points buy items directly in the lucky shop (per-item price). Lucky points are per role and never expire.
- Owner changes cost, odds, duplicate bonuses, on/off, per-item "on the wheel" and lucky price in the admin UI; no code change.
- Respect "reduce motion". Nothing may delay or hide the spin button, the result, the balances, or the odds. A shop closed to a person closes the wheel for them.
- Stack: Next.js 16 (read `node_modules/next/dist/docs/`), React 19, Tailwind 4, shadcn/ui, Motion, next-themes. Existing light/dark and day/night sea scenery. No new dependencies without need.

## Brand Commitments
Name TalkBuddyNTU; tagline "Be brave. Start speaking."; Ocean identity with Gió the seagull, pearls (`PearlIcon`), the sea scene and rarity tags/gradients already in the shop. Must not look like an official university product (not approved by the university). English UI after sign-in; only the home page is bilingual (EN/VI).

## Evidence on Hand
Real screens: `docs/images/` (screenshots). Specs in `docs/superpowers/specs/` (ui-redesign, living-sea, lucky-wheel). Preview screenshots of the current wheel were taken 2026-12-18 (see session). No user research or analytics exist; do not invent testimonials or usage numbers.

## Product Principles
1. The wheel is honest: the real odds and the cost are always visible, and the animation never decides anything.
2. Points are earned by speaking; spending them should feel like a reward for effort, not a slot machine.
3. One world: anything new reads as the same sea, the same Gió, the same rarity language as the shop.
4. Never block the task: spin, result, balance and the way back to the shop stay one glance away, also on a phone.

## Accessibility & Inclusion
Honor `prefers-reduced-motion`; results announced in a live region; contrast on tinted rarity cards; touch targets for phones. The site is Vietnamese by default, with English one tap away; every text is written in both, side by side: `t('English', 'Tiếng Việt')`. Speaking cards, quiz questions, Gió's letter, item names and admin pages stay English. Friendly "bạn"; a tutor is "trợ giảng". Learners are non-native English speakers: short, plain copy in both languages.
