import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { Gull } from '@/components/gull';
import { PearlIcon } from '@/components/icons';
import { Koi, Turtle } from '@/components/sea-banner';
import { combos, ShopArt, splitHat } from '@/components/shop-art';
import { frameColour, graphemes, parseLook } from './look';
import { EN, type T } from './lang';
import type { Rarity } from './rarity';
import { drawnLook } from './sea';
import type { PublicShare } from './shares';

/**
 * The picture of a shared win. next/og knows no CSS classes, grid or variables and only part of flexbox, so the site's own
 * components cannot be used as they are: our drawings go in as finished SVG pictures and the rest is laid out again here.
 */
export const SHAPES = { tall: { width: 1080, height: 1350 }, wide: { width: 1200, height: 630 } } as const;
export type Shape = keyof typeof SHAPES;

const INK = '#1d1a17';
const PAPER = '#e9dcc0';
const CREAM = '#f4ead3';
// the shop's rarity hues, as flat printing inks (see umbrella.tsx): the plate behind the item, the tag and the tag's words
const TINT: Record<Rarity, [string, string, string]> = {
  normal: ['#f3e9d2', '#5d5240', CREAM],
  rare: ['#c5dde3', '#2f6690', CREAM],
  epic: ['#d9cbea', '#5f4387', CREAM],
  legendary: ['#f6d68a', '#e2a336', INK],
  mythic: ['#f3bfd0', '#a83263', CREAM],
};
const FOR = { wheel: 'on the lucky wheel', challenge: 'for 7 daily challenges', streak: 'for 30 days in a row' } as const;

const FOR_VI = { wheel: 'từ vòng quay may mắn', challenge: 'sau 7 thử thách hằng ngày', streak: 'nhờ 30 ngày liên tiếp' } as const;

/** Letters with their accents joined on (the picture's fonts misplace loose ones), and no name so long that the prize is pushed out. */
const tidy = (name: string) => {
  const letters = graphemes(name.normalize('NFC'));
  return letters.length > 48 ? `${letters.slice(0, 47).join('').trimEnd()}…` : letters.join('');
};
/** "Linh won Golden Koi", for the picture and the page's title. */
export const headline = (s: Pick<PublicShare, 'name' | 'item'>, t: T = EN) => `${s.name ? tidy(s.name) : t('An NTU student', 'Một sinh viên NTU')} ${t('won', 'nhận được')} ${s.item.name.normalize('NFC')}`;
/** The one address of a share's picture as it stands now: the choices are in it, so a changed choice is a new picture everywhere. */
export const pictureUrl = (id: string, shape: Shape, s: Pick<PublicShare, 'name' | 'look'>) => `/win/${id.toLowerCase()}/picture?shape=${shape}&v=${+!!s.name}${+!!s.look}`;
export const reason = (s: Pick<PublicShare, 'win'>, t: T = EN) => t(FOR[s.win], FOR_VI[s.win]);

const fonts = Promise.all(
  (['Bold', 'ExtraBold'] as const).map(async (cut) => ({
    name: 'Vietnam',
    data: await readFile(join(process.cwd(), `assets/fonts/BeVietnamPro-${cut}.ttf`)),
    weight: cut === 'Bold' ? (700 as const) : (800 as const),
  })),
);

const uri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** Any of our SVG drawings as a picture. The small ones get some room round them: a picture is cut at its edge, a drawing on a page is not. */
async function drawn(svg: ReactElement) {
  // imported here because Next.js refuses it at the top of a file that pages can reach
  const { renderToStaticMarkup } = await import('react-dom/server');
  return uri(renderToStaticMarkup(svg).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('viewBox="0 0 64 64"', 'viewBox="-3 -5 70 70"').replaceAll('currentColor', '#0b2a42'));
}

/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- these are drawn into a picture, not put on a page */
const Img = ({ src, size, style }: { src: string; size: number; style?: CSSProperties }) => <img src={src} width={size} height={size} style={{ objectFit: 'contain', ...style }} />;
const middle: CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center' };

const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
const known = new Map<string, string>();
/**
 * An emoji as a picture. next/og can fetch them itself, but from an older set, and it draws nothing when that fails. Here a failed
 * fetch stops the picture, so a blank one is never sent or kept; an emoji the set does not have becomes the pearl the shop shows for no look.
 */
async function emoji(e: string) {
  const had = known.get(e);
  if (had) return had;
  const code = [...(e.includes('\u200d') ? e : e.replaceAll('\ufe0f', ''))].map((c) => c.codePointAt(0)!.toString(16)).join('-');
  const r = await fetch(`https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.2/assets/svg/${code}.svg`, { signal: AbortSignal.timeout(5000) });
  if (!r.ok && r.status !== 404) throw new Error(`emoji ${code}: ${r.status}`);
  const src = r.ok ? uri(await r.text()) : await drawn(<PearlIcon className="" />);
  known.set(e, src);
  return src;
}
/** One sign of a look: an emoji, or a plain letter. */
const sign = async (e: string, size: number, style?: CSSProperties) =>
  EMOJI.test(e) ? <Img key={e} src={await emoji(e)} size={size * 0.86} style={{ margin: size * 0.07, ...style }} /> : <div key={e} style={{ ...middle, height: size, fontSize: size * 0.86, lineHeight: 1, ...style }}>{e}</div>;

/** What ShopArt draws, still and at one size. */
async function art(look: string, size: number, pics: Record<string, string>): Promise<ReactNode> {
  const d = parseLook(look);
  if (d) {
    const inner = d.bg ? size * 0.76 : size;
    const picture = d.pic ? pics[d.pic] && <Img src={pics[d.pic]} size={inner} /> : await art(d.e ?? '', inner, pics);
    return <div style={{ ...middle, width: size, height: size, borderRadius: size, ...(d.bg && { background: d.bg }), ...(d.glow && { boxShadow: `0 0 ${size / 6}px ${d.glow}` }) }}>{picture}</div>;
  }
  const parts = graphemes(look);
  if (drawnLook(look) || !look) return <Img src={await drawn(ShopArtSvg(look))} size={size} />;
  if (parts.length !== 2) {
    const each = size / parts.length;
    return <div style={{ ...middle, width: size, height: size }}>{await Promise.all(parts.map((p) => sign(p, each)))}</div>;
  }
  const layers = combos[look] ?? [{ e: parts[0], s: 92, x: 46, y: 50 }, { e: parts[1], s: 46, x: 74, y: 74 }];
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size }}>
      {await Promise.all(layers.map(async (l, i) => {
        const s = (size * l.s) / 100;
        return <div key={i} style={{ ...middle, position: 'absolute', width: s, height: s, left: (size * l.x) / 100 - s / 2, top: (size * l.y) / 100 - s / 2 }}>{await sign(l.e, s)}</div>;
      }))}
    </div>
  );
}
const ShopArtSvg = (look: string) => <ShopArt look={look} className="" />;

/** A frame look round whatever is inside. next/og has no double or two-colour borders, so those are boxes inside boxes. */
function Framed({ look, size, width, radius, fill, children }: { look: string; size: number; width: number; radius: number; fill: string; children: ReactNode }) {
  const d = parseLook(look);
  const c = frameColour(look);
  const box = (s: number, r: number, more: CSSProperties, inside: ReactNode) => <div style={{ ...middle, width: s, height: s, borderRadius: r, overflow: 'hidden', ...more }}>{inside}</div>;
  const inner = (gap: number, more: CSSProperties = {}) => box(size - gap * 2, Math.max(0, radius - gap), { background: fill, ...more }, children);
  if (d?.s === 'gradient') return box(size, radius, { backgroundImage: `linear-gradient(135deg, ${d.c}, ${d.c2})` }, inner(width));
  if (d?.s === 'double') return box(size, radius, { background: c }, box(size - width * 0.7, radius - width * 0.35, { background: fill }, inner(width * 0.7, { border: `${width * 0.35}px solid ${c}` })));
  return box(size, radius, { background: fill, border: `${width}px ${d?.s === 'dashed' ? 'dashed' : 'solid'} ${c}` }, children);
}

/** The person as others see them here: photo, shop avatar or Gió, in their frame, with their hat on. */
async function face(look: NonNullable<PublicShare['look']>, size: number, pics: Record<string, string>) {
  const inside = look.photo ? <img src={look.photo} width={size} height={size} style={{ objectFit: 'cover' }} /> : look.avatar ? await art(look.avatar, size * 0.62, pics) : <Img src={await drawn(<Gull pose="wait" className="" />)} size={size * 0.66} />;
  const hat = look.hat && (await art(splitHat(look.hat).hat, size * 0.56, pics));
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size }}>
      <Framed look={look.frame ?? CREAM} size={size} width={size / 18} radius={size / 2} fill="#dff3f6">{inside}</Framed>
      {hat && <div style={{ display: 'flex', position: 'absolute', left: size * 0.22, top: size * -0.34, transform: 'rotate(6deg)' }}>{hat}</div>}
    </div>
  );
}

const ROWS = ['#7fa3b0', '#2f6690', '#173a63'];

/** Paper above, three rows of printed water below with koi and a turtle in it. */
const backdrop = (w: number, h: number, sea: number) => {
  const crest = (y: number, step: number, lift: number) => {
    let d = `M${-step} ${y}`;
    for (let x = -step; x < w + step; x += step) d += `q${step / 2} ${-lift} ${step} 0`;
    return d;
  };
  const row = (y: number, i: number, step: number, lift: number) => (
    <g key={y}>
      <path d={`${crest(y, step, lift)}V${h}H${-step}z`} fill={`url(#scales${i})`} />
      <path d={crest(y, step, lift)} fill="none" stroke={CREAM} strokeWidth="7" />
    </g>
  );
  const top = h - sea;
  return drawn(
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      <defs>
        {/* each scale is a disc over the ones above it, as the prints cut them */}
        {ROWS.map((colour, i) => (
          <pattern key={colour} id={`scales${i}`} width="84" height="42" patternUnits="userSpaceOnUse">
            {[[42, 21], [0, 42], [84, 42], [42, 63], [0, 84], [84, 84]].flatMap(([x, y]) =>
              [40, 28, 16].map((r) => <circle key={`${x} ${y} ${r}`} cx={x} cy={y} r={r} fill={colour} stroke={CREAM} strokeOpacity=".3" strokeWidth="3" />),
            )}
          </pattern>
        ))}
      </defs>
      <rect width={w} height={h} fill={PAPER} />
      {row(top, 0, 270, 62)}
      <Koi at={`translate(${w * 0.86} ${top + sea * 0.2}) rotate(-24) scale(3.4)`} fill="#c0412a" patch={CREAM} />
      {row(top + sea * 0.3, 1, 216, 48)}
      <Turtle at={`translate(${w * 0.13} ${top + sea * 0.5}) scale(2.2)`} />
      {row(top + sea * 0.62, 2, 240, 40)}
      <Koi at={`translate(${w * 0.9} ${top + sea * 0.84}) scale(-2.6 2.6)`} fill={CREAM} patch="#c0412a" />
    </svg>,
  );
};

/** Smaller letters for a longer name, so it stays within four lines. */
const fit = (text: string, big: number) => Math.round(big * Math.min(1, Math.max(0.5, Math.sqrt(26 / Math.max(1, text.length)))));

export async function winPicture(share: PublicShare, shape: Shape) {
  const { width, height } = SHAPES[shape];
  const tall = shape === 'tall';
  const { item, look, pics } = share;
  const [plate, tag, tagInk] = TINT[item.rarity];
  const disc = tall ? 560 : 360;
  const size = disc * 0.62;
  const text = headline(share);
  const [back, person, thing, cuts] = await Promise.all([
    backdrop(width, height, tall ? 330 : 150),
    look && face(look, disc * 0.36, pics),
    item.type === 'frame' ? null : art(item.look, size, pics),
    fonts,
  ]);
  const prize = thing ?? <Framed look={item.look} size={size} width={size / 10} radius={size / 7} fill={CREAM}><Img src={await drawn(<Gull pose="wait" className="" />)} size={size * 0.66} /></Framed>;
  const made = new ImageResponse(
    (
      <div style={{ display: 'flex', width, height, position: 'relative', fontFamily: 'Vietnam', color: INK }}>
        <img src={back} width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width, height: height - (tall ? 410 : 180), padding: tall ? '64px 72px 0' : '44px 64px 0', flexDirection: tall ? 'column' : 'row', alignItems: 'center', justifyContent: tall ? 'space-between' : 'flex-start' }}>
          <div style={{ display: 'flex', position: 'relative', flexShrink: 0, width: disc, height: disc }}>
            <div style={{ ...middle, width: disc, height: disc, borderRadius: disc, background: plate, border: `${disc / 90}px solid ${INK}` }}>
              <div style={{ ...middle, width: disc * 0.9, height: disc * 0.9, borderRadius: disc, border: `${disc / 140}px solid ${tag}` }}>{prize}</div>
            </div>
            {person && <div style={{ display: 'flex', position: 'absolute', right: disc * -0.06, bottom: 0 }}>{person}</div>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', ...(!tall && { flex: 1 }), alignItems: tall ? 'center' : 'flex-start', marginLeft: tall ? 0 : 56, textAlign: tall ? 'center' : 'left' }}>
            <div style={{ display: 'block', lineClamp: 4, fontSize: fit(text, tall ? 82 : 68), fontWeight: 800, lineHeight: 1.16, letterSpacing: '-0.02em', wordBreak: 'break-word' }}>{text}</div>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: tall ? 22 : 20, fontSize: tall ? 38 : 30, fontWeight: 700 }}>
              <div style={{ display: 'flex', background: tag, color: tagInk, borderRadius: 99, padding: '4px 22px 6px', marginRight: 18, fontWeight: 800 }}>{item.rarity[0].toUpperCase() + item.rarity.slice(1)}</div>
              {reason(share)}
            </div>
          </div>
        </div>
        <div style={{ ...middle, position: 'absolute', left: 0, bottom: tall ? 34 : 10, width, color: CREAM, fontSize: tall ? 40 : 28, fontWeight: 800 }}>talkbuddyntu.com</div>
      </div>
    ),
    { width, height, fonts: await cuts },
  );
  // finished before anything is sent: a picture that fails halfway must be an error, not a broken one kept for 5 minutes
  return new Response(await made.arrayBuffer(), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300, s-maxage=300' } });
}
