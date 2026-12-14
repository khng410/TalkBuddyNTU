# UI/UX Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [x]`) syntax.

**Goal:** Give every screen the Ocean identity, add a public home page, and make every action visibly respond.

**Architecture:** Tailwind v4 theme tokens in `globals.css`, shadcn/ui components in `src/components/ui`, app pieces in `src/components`. Pages are restyled in place; server actions and `src/lib` (except one redirect in `web.ts`) do not change.

**Tech Stack:** Next.js 16.5.1, React 19, Tailwind v4 with `@tailwindcss/turbopack` (see `node_modules/next/dist/docs/app/getting-started/css.md`), shadcn/ui, lucide-react, next-themes, motion.

**Spec:** docs/superpowers/specs/2026-12-14-ui-redesign-design.md

## Global Constraints

- Colours: navy `#0b2a42`, teal `#0e7c86`, aqua `#7fd1d8`, coral `#ff7a59`, pale sea `#f2f9fb`. Text pairs reach 4.5:1.
- Server actions, access checks and `src/lib` stay as they are. Forms keep `action={...}`.
- Addresses stay; only the on-screen word "Meetings" becomes "Classes".
- Motion respects `prefers-reduced-motion`; `motion` is used on the home page only.
- `npm test`, `npm run lint`, `npm run build` pass after each task.
- Stay on `feature-branch`. No commit or push unless the owner asks.

## Review Focus

- A submit button with `name`/`value` (accept or refuse an appeal) still sends them.
- Tailwind's reset must not break the video room's own layout.
- A blocked or deactivated person still sees why; only a plain signed-out visitor loses the red message.
- Long names, topics and chat lines wrap on a 360px screen without sideways scrolling of the page.
- Forms that submit by address (my-classes search, log filter) still work.

---

### Task 1: Theme, logo, header, footer

**Files:** `package.json`, `next.config.ts`, `components.json`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/icon.svg` (replaces `favicon.ico`), `src/components/{logo,header,theme,submit,error-banner}.tsx`, `src/components/ui/*`, `tests/theme.test.ts`

**Produces:** `<Logo />`, `<SubmitButton {...ButtonProps}>` (spinner and disabled while its own form submits), `<ErrorBanner error={string | undefined} />`, `<ThemeToggle />`.

- [x] Test `theme colours are readable`: parse `--x` / `--x-foreground` pairs from the `:root` and `.dark` blocks of `globals.css`, assert each contrast ratio >= 4.5. Run `npx vitest run tests/theme.test.ts`, expect FAIL.
- [x] Install; `shadcn init`; add button, card, input, textarea, label, table, badge, dropdown-menu, sheet.
- [x] Ocean tokens for light and dark (coral buttons take navy text). Base layer for plain `h1 h2 h3 a table form label input select textarea button` so unconverted screens look right. Keep `.row .error .notices .chat` and the LiveKit rules. Test passes.
- [x] Logo (bubble, wave, coral dot), header (links per spec; Admin dropdown; sheet on phones; theme toggle), footer (purpose line, About `/#why`, Contact `/#contact`, Privacy).
- [x] lint, build.

### Task 2: Feedback

**Files:** `src/app/{loading,not-found,error}.tsx`, `src/components/empty.tsx`, `src/app/template.tsx` (CSS fade-in)

**Produces:** `<Empty title action? />`.

- [x] Write them; lint, build.

### Task 3: Home and sign-in

**Files:** `src/app/page.tsx`, `src/components/home.tsx`, `src/app/login/page.tsx`, `src/lib/web.ts`, `src/proxy.ts` untouched

- [x] `/`: signed in redirects to `/meetings`; otherwise `<Home />` with hero, how it works (book, join, earn), why it exists (problem, purpose, vision, about), contact (`ngkhanh4102005@gmail.com`). EN/VI switch, both texts in one object in `home.tsx`.
- [x] `signedIn()`: a visitor with no session goes to `/login` with no `error`; blocked, deactivated and non-Google cases keep their messages.
- [x] `/login` restyled; lint, build, `npm test`.

### Task 4: Student screens

**Files:** `src/app/meetings/page.tsx`, `meetings/[id]/{page,memo,safety}.tsx`, `meetings/fields.tsx`, `meetings/new/page.tsx`, `my-meetings/page.tsx`, `shop/page.tsx`

- [x] Class list as cards (language, level, time, tutor, seats taken if the list query already gives it).
- [x] Class page: header card with the main action, sections as cards, destructive buttons in the destructive style and last.
- [x] My classes and shop as cards with `<Empty />`; every `<button>` becomes `<SubmitButton>`, every error `<ErrorBanner />`.
- [x] lint, build, `npm test`.

### Task 5: Check and publish (17-18/12)

- [ ] Local run (README; move `supabase/.temp/rest-version` aside and restore). The owner signs in; screenshot each screen at 1280px and 390px, light and dark; fix what is wrong.
- [ ] With the owner's permission: check no live class, back up, `git push origin HEAD:main HEAD:feature-branch`. No migrations.

### Task 6: Remaining screens (19-25/12)

**Files:** `tutor/apply`, `report/{page,form}`, `appeal/{page,[id]/page}`, `privacy`, `admin/*/page.tsx`, `meetings/[id]/room/{page,room,chat,hand,panel,notices}.tsx`

- [x] Same components; tables scroll sideways in their own box.
- [x] Room: override LiveKit `--lk-*` variables with Ocean; keep its controls.
- [ ] lint, build, `npm test`, browser walkthrough, demo data, rehearsal.
