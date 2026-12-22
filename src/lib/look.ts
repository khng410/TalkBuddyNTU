import type { CSSProperties } from 'react';

/**
 * What a shop item's `look` text stands for. It is either plain text as before (emoji, or a colour for a frame),
 * or a design saved as JSON. Runs in the browser too.
 */
export const MOVES = ['bob', 'sway', 'pulse', 'twinkle'] as const;
export const FRAME_STYLES = ['solid', 'dashed', 'double', 'gradient'] as const;

export type Design = {
  e?: string; // one or two emoji
  pic?: string; // id of an uploaded picture
  bg?: string;
  glow?: string;
  move?: (typeof MOVES)[number];
  c?: string; // frame colour
  c2?: string; // second colour of a two-colour frame
  s?: (typeof FRAME_STYLES)[number];
};

export const graphemes = (text: string) => [...new Intl.Segmenter().segment(text)].map((g) => g.segment);

const colour = (v: unknown) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);

/** The design a look holds; null for plain text, and for anything that is not a sound design. */
export function parseLook(look: string): Design | null {
  if (!look.startsWith('{')) return null;
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(look);
  } catch {
    return null;
  }
  // every value given must be sound: a design is never quietly saved with part of it missing
  const ok: Record<keyof Design, (v: unknown) => unknown> = {
    e: (v) => (typeof v === 'string' && v.length <= 20 && graphemes(v).length >= 1 && graphemes(v).length <= 2 ? v : undefined),
    pic: (v) => (typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v) ? v : undefined),
    bg: colour,
    glow: colour,
    c: colour,
    c2: colour,
    move: (v) => MOVES.find((m) => m === v),
    s: (v) => FRAME_STYLES.find((s) => s === v),
  };
  const d: Record<string, unknown> = {};
  for (const [key, check] of Object.entries(ok)) {
    if (raw[key] === undefined) continue;
    if ((d[key] = check(raw[key])) === undefined) return null;
  }
  const design = d as Design;
  if ([design.e, design.pic, design.c].filter(Boolean).length !== 1) return null;
  if (design.s === 'gradient' && !design.c2) return null;
  return design;
}

/** A design as saved. One that says no more than plain text could is saved as plain text. */
export function writeLook(d: Design): string {
  if (!d.c && !d.e && !d.pic) return ''; // nothing left to design
  const s = d.s === 'solid' ? undefined : d.s;
  if (d.c) return s ? JSON.stringify({ c: d.c, c2: s === 'gradient' ? d.c2 : undefined, s }) : d.c;
  if (d.e && !d.bg && !d.glow && !d.move) return d.e;
  return JSON.stringify({ e: d.pic ? undefined : d.e, pic: d.pic, bg: d.bg, glow: d.glow, move: d.move });
}

/** What may be stored for a look; null when it claims to be a design and is not a sound one. */
export function cleanLook(look: string): string | null {
  const text = look.trim();
  if (!text.startsWith('{')) return text.slice(0, 20);
  const design = parseLook(text);
  return design && writeLook(design);
}

/** The one colour that stands for a frame, for its shadow. */
export const frameColour = (look: string) => parseLook(look)?.c ?? look;

/** The border of a frame look. `fill` is what is behind the inside, which a two-colour border has to repaint. */
export function frameStyle(look: string, width: number, fill = 'var(--card)'): CSSProperties {
  if (!look) return {};
  const d = parseLook(look);
  if (!d) return { border: `${width}px solid ${look}` };
  if (!d.c) return {};
  if (d.s === 'gradient') {
    return { border: `${width}px solid transparent`, background: `linear-gradient(${fill}, ${fill}) padding-box, linear-gradient(135deg, ${d.c}, ${d.c2}) border-box` };
  }
  // a double line needs three pixels to show as two
  return { border: `${d.s === 'double' ? Math.max(3, width) : width}px ${d.s ?? 'solid'} ${d.c}` };
}
