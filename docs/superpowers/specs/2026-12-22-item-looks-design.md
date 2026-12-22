# Customise how shop items look (upload + designer)

## Context
On `/admin/items`, an item's look is one short text box: an emoji, or a colour for a frame. The owner wants to upload a picture or design the look, for avatar, hat, badge and frame, when adding and when editing. Demo is 2026-12-26.

**Goals:** upload a picture, or design (emoji pick and pair, frame colours and style, background and glow, motion), with a live preview; the result shows everywhere the item shows.
**Not goals:** players uploading items; video or GIF; a drawing canvas; changes to prices, rarity or the wheel.
**Would be a failure:** an existing item looks different; a designed item shows as raw code text anywhere; the upload accepts something that is not a picture.

## Approaches
- **A. Keep the one `look` text field; a design is saved inside it (chosen by the owner).** One small picture table, one shared renderer. Old emoji and colours unchanged.
- B. Separate design columns. Tidier, but shop, header, wheel and admin database functions all change.
- C. Flatten every design to a picture. Least code, but no motion and no re-editing.

## What the owner sees (same block in "Add an item" and "Edit")
```
Look                                         [ live preview ]
 ( Emoji | Picture )
 Emoji:   grid, pick 1 or 2 (two combine) · or type one
 Picture: [Choose a picture]  PNG/JPG/WebP
 ☐ Background [colour]   ☐ Glow [colour]   Motion: none / bob / sway / pulse / twinkle
Frame kind instead shows:  Style: solid / dashed / double / two-colour   Colour [ ] [ ]
```

## How it works
- `look` is either the old plain text, or JSON: `{e | pic, bg?, glow?, move?}`, or for a frame `{c, c2?, s?}`.
- New `src/lib/look.ts` (pure): `parseLook`, `cleanLook` (strict: `#rrggbb` colours, listed motions and styles, uuid for `pic`, at most 2 emoji; re-serialises; plain text keeps the 20-character cut), `frameStyle(look, width)`.
- `cleanLook` replaces the two `.slice(0, 20)` calls in `createItem` and `changeItems` (`src/lib/shop.ts`).
- Upload happens as soon as a file is chosen, through its own owner-only server action, which returns the picture id for the preview.
  - Shrink in the browser with `smaller()` (`components/photo-input.tsx`), with a new option to keep transparency (no white fill, PNG/WebP).
  - `savePicture()` in `src/lib/photo.ts` reuses `reencode` (256 px, fit inside, webp).
  - `supabase/migrations/0034_item_pictures.sql`: `item_pictures(id, image, created_at)`, RLS on, `service_role` only, same pattern as `0023_photos.sql`.
  - `src/app/api/item-picture/[id]/route.ts`: signed-in only, like `api/photo/[id]`, cached long (a new upload gets a new id).
  - Abandoned uploads stay in the table (`ponytail:` comment; clean up if it ever grows).

## Where looks are drawn (all must go through the shared code)
- `components/shop-art.tsx`: `ShopArt` handles `pic`, background, glow and motion (reuse the `combo-*` classes; designed emoji sized with container units like `Combo`); `splitHat` accepts a design.
- `app/name.tsx`: avatar, hat and badge use `ShopArt` for designs (plain emoji stay text); frame uses `frameStyle`.
- `components/item-art.tsx`, `components/profile-card.tsx`, `app/profile/view.tsx`, `components/admin-items.tsx`: frame uses `frameStyle`.
- Before finishing, grep for `.look` again and check the wheel result and lucky shop.

## The form
- New `src/components/look-editor.tsx` (client): the editor, emitting a hidden `look` input, plus the "Add an item" form (it needs the chosen kind in state). The existing server action `add` in `app/admin/items/page.tsx` stays.
- `components/admin-items.tsx` Edit row: the editor replaces the Look box. An untouched look stays the exact same string, so `changedFields` does not see a change.
- Native `<input type="color">` and radios; no new dependency. Follow the site's current style (impeccable: read `reference/craft-floor.md` before UI edits). Keyboard usable, phone width, dark mode, motion off under reduced motion.

