'use client';
/**
 * Seven sea animals for the water of the home hero, drawn like a woodblock print (ukiyo-e): a firm ink outline, flat
 * colour from a small palette (indigo, vermilion, ochre, cream), and wave-scale patterns instead of shading. The
 * colours are fixed, so they read the same in light and dark. Each is an absolute <svg>, drawn facing left.
 */
import { useEffect, useRef } from 'react';
import { useStill } from './still';

const ink = '#14213d';
const indigo = '#2b4a7a';
const deep = '#1d3560';
const cream = '#f4e9cf';
const red = '#d9482b';
const ochre = '#e3a84a';
const rose = '#e58a8a';
const teal = '#2a8c8c';
type Props = { className: string; name: string };

const Svg = ({ viewBox, className, name, children }: Props & { viewBox: string; children: React.ReactNode }) => (
  <svg viewBox={viewBox} data-animal={name} className={`pointer-events-auto absolute overflow-visible ${className}`} strokeLinejoin="round" strokeLinecap="round">
    {children}
  </svg>
);
// a woodblock eye: cream disc, ink ring, ink pupil looking left
const Eye = ({ x, y, r = 3, w = 1 }: { x: number; y: number; r?: number; w?: number }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={cream} stroke={ink} strokeWidth={w} />
    <circle cx={x - r * 0.25} cy={y} r={r * 0.55} fill={ink} />
  </>
);

export const Shark = ({ className, name }: Props) => (
  <Svg viewBox="0 0 300 130" className={className} name={name}>
    <defs>
      {/* seigaiha: the overlapping-wave scale pattern of Japanese prints */}
      <pattern id="hb-sei" width="20" height="10" patternUnits="userSpaceOnUse">
        <g fill="none" stroke={cream} strokeWidth="0.8" opacity="0.55">
          <circle cx="10" cy="10" r="9" /><circle cx="10" cy="10" r="6" /><circle cx="10" cy="10" r="3" />
          <circle cx="0" cy="0" r="9" /><circle cx="0" cy="0" r="6" /><circle cx="0" cy="0" r="3" />
          <circle cx="20" cy="0" r="9" /><circle cx="20" cy="0" r="6" /><circle cx="20" cy="0" r="3" />
        </g>
      </pattern>
      <clipPath id="hb-shark-body"><path d="M6 64C40 38 90 30 150 33C196 35 232 42 254 52L254 70C226 82 160 94 100 90C58 87 24 76 6 64Z" /></clipPath>
    </defs>
    <g stroke={ink} strokeWidth="1.600">
      <path d="M122 84C132 100 144 112 158 120C140 112 126 100 110 88Z" fill={deep} />
      <g className="ha-wag"><path d="M250 50C266 42 282 24 296 4C292 26 286 44 278 60C288 76 294 96 292 120C276 104 262 88 250 72Z" fill={deep} /></g>
      <path d="M128 35C138 14 156 0 176 -6C170 12 172 28 184 38Z" fill={deep} />
      <path d="M200 38C203 30 208 25 215 23C214 29 215 35 219 41Z" fill={deep} />
      <path d="M6 64C40 38 90 30 150 33C196 35 232 42 254 52L254 70C226 82 160 94 100 90C58 87 24 76 6 64Z" fill={indigo} />
      <g clipPath="url(#hb-shark-body)" stroke="none">
        <rect x="0" y="28" width="260" height="68" fill="url(#hb-sei)" />
        {/* the white belly, cut off from the back by a wave-like line */}
        <path d="M0 66q8 6 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0V100H0Z" fill={cream} />
      </g>
      <path d="M6 64C40 38 90 30 150 33C196 35 232 42 254 52L254 70C226 82 160 94 100 90C58 87 24 76 6 64Z" fill="none" />
      <path d="M152 88C156 98 160 104 168 108C166 100 168 94 170 88Z" fill={deep} />
      <path d="M200 84C206 96 212 102 220 106C216 98 216 92 216 82Z" fill={deep} />
      <g className="ha-fin"><path d="M108 86C96 104 82 118 64 126C94 122 122 106 142 92Z" fill={indigo} /></g>
      <path d="M92 48C97 56 97 64 92 72M102 48C107 56 107 64 102 72M112 49C117 56 117 64 112 71M122 50C126 56 126 63 122 69" fill="none" strokeWidth="2" />
      <path d="M12 58q3-2 6 0" fill="none" strokeWidth="1.200" />
      <Eye x={40} y={54} r={7} w={1.600} />
      <path d="M10 69C26 72 46 74 64 71Q68 72 70 76" fill="none" strokeWidth="2" />
    </g>
    <rect x="224" y="46" width="10" height="10" fill={red} stroke={ink} strokeWidth="1" />
  </Svg>
);

export const Jellyfish = ({ className, name }: Props) => (
  <Svg viewBox="0 0 40 70" className={className} name={name}>
    <g stroke={ink} strokeWidth="1.600">
      <path d="M11 26q-5 12 1 22t-1 20M20 27q4 14-1 24t3 19M29 26q5 12-1 22t1 20" fill="none" stroke={rose} strokeWidth="2.400" />
      <path d="M11 26q-5 12 1 22t-1 20M20 27q4 14-1 24t3 19M29 26q5 12-1 22t1 20" fill="none" strokeWidth="0.700" opacity="0.7" />
      <path d="M3 28C3 8 37 8 37 28Q31 24 28 28Q24 24 20 28Q16 24 12 28Q8 24 3 28Z" fill={rose} />
      <path d="M9 24Q10 15 20 12M20 12Q30 15 31 24M15 26Q15 18 20 14M25 26Q25 18 20 14" fill="none" strokeWidth="0.900" />
      <circle cx="20" cy="17" r="2.200" fill={red} strokeWidth="0.900" />
    </g>
  </Svg>
);

export const Seahorse = ({ className, name }: Props) => (
  <Svg viewBox="0 0 32 62" className={className} name={name}>
    <g stroke={ink} strokeWidth="1.600">
      <g className="ha-flutter"><path d="M22 15C29 18 29 28 23 33L24 38C20 36 20 34 21 31Z" fill={red} /></g>
      <path d="M17 4L18 -1L21 3L24 0L24 8Z" fill={red} />
      <path d="M18 4C12 4 8 7 2 10L3 13L8 13C6 18 2 23 4 30C6 36 12 38 12 43C12 48 8 52 10 56C12 61 20 61 20 56C21 52 15 52 16 55C16 52 21 48 21 43C21 38 23 34 23 28C23 22 21 18 22 12C22 7 21 4 18 4Z" fill={ochre} />
      <path d="M5 24q5 2 10 0M5 30q6 2 11 0M10 36q4 2 8 0M11 42q4 2 7 0" fill="none" strokeWidth="1" />
      <Eye x={13} y={9} r={2.600} w={1} />
    </g>
  </Svg>
);

export const Pufferfish = ({ className, name }: Props) => (
  <Svg viewBox="0 0 48 38" className={className} name={name}>
    <g stroke={ink} strokeWidth="1.700">
      <g className="ha-wag"><path d="M38 20L46 12L46 28Z" fill={red} /></g>
      <path d="M19 5L21 -1L24 5M30 6L35 2L34 9M9 8L7 2L14 6M33 33L37 36L31 36M12 33L10 37L16 35M40 14L45 9L43 17" fill={cream} />
      <ellipse cx="22" cy="20" rx="18" ry="15" fill={ochre} />
      <path d="M6 24C14 34 30 34 38 24C30 28 14 28 6 24Z" fill={cream} />
      <path d="M17 12q2-3 4 0M25 11q2-3 4 0M31 16q2-3 4 0M13 18q2-3 4 0M22 17q2-3 4 0" fill="none" strokeWidth="0.900" />
      <path d="M24 22q5 4 9-1Q31 28 24 26Z" fill={red} />
      <Eye x={10} y={17} r={3.600} w={1.200} />
      <path d="M3 24q2 3 5 1" fill="none" />
    </g>
  </Svg>
);

export const Manta = ({ className, name }: Props) => (
  <Svg viewBox="-6 -12 180 88" className={className} name={name}>
    <g stroke={ink} strokeWidth="3">
      <g className="ha-wag">
        <path d="M110 42C132 40 152 32 170 22" fill="none" strokeWidth="5" />
        <path d="M110 42C132 40 152 32 170 22" fill="none" stroke={deep} strokeWidth="2" />
      </g>
      <g className="ha-flap">
      <path d="M2 40C14 34 22 22 34 14C60 -2 100 -2 134 22C146 32 148 40 150 46C120 50 96 52 62 54C36 56 14 50 2 40Z" fill={teal} />
      <path d="M2 40C20 44 36 48 62 50C96 48 120 46 150 46C120 50 96 52 62 54C36 56 14 50 2 40Z" fill={cream} />
      <path d="M2 40C-2 34 0 28 6 24L12 32ZM2 40C-4 42 -2 50 4 52L12 44Z" fill={teal} />
      <path d="M40 22C60 10 96 10 122 26M52 28C70 18 98 18 116 30" fill="none" stroke={cream} strokeWidth="2" opacity="0.7" />
      <path d="M30 51q5-3 10 0M46 52q5-3 10 0M62 52q5-3 10 0" fill="none" strokeWidth="1.600" />
      </g>
      <Eye x={20} y={32} r={4} w={2} />
      <path d="M9 50q5 3 10 0" fill="none" strokeWidth="2.200" />
    </g>
  </Svg>
);

export const Otter = ({ className, name }: Props) => (
  <Svg viewBox="0 0 70 34" className={className} name={name}>
    <g stroke={ink} strokeWidth="1.100">
      <path d="M2 29q4-3 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0" fill="none" stroke={teal} strokeWidth="1.400" />
      <path d="M52 20C60 16 66 18 68 22C64 25 56 26 50 25Z" fill="#6e452c" />
      <path d="M10 18C18 12 40 10 54 16C58 20 54 26 44 26C30 28 16 26 10 22Z" fill="#8a5a3a" />
      <path d="M16 22C26 24 40 24 50 22" fill="none" strokeWidth="0.800" />
      <path d="M29 14Q29 7 35 7Q41 7 41 14Z" fill={rose} />
      <path d="M35 7V14M31 9L32 14M39 9L38 14" fill="none" strokeWidth="0.600" />
      <path d="M22 16L19 11M45 15L48 10" fill="none" strokeWidth="2" stroke="#8a5a3a" />
      <ellipse cx="12" cy="15.500" rx="9" ry="6" fill="#8a5a3a" />
      <circle cx="7" cy="10.500" r="1.200" fill="#8a5a3a" /><circle cx="17" cy="10.500" r="1.200" fill="#8a5a3a" />
      <ellipse cx="8" cy="17.500" rx="5" ry="3" fill={cream} />
      <circle cx="9" cy="13.600" r="1.100" fill={ink} /><circle cx="15" cy="13.600" r="1.100" fill={ink} />
      <ellipse cx="4" cy="16.400" rx="1.300" ry="1" fill={ink} />
      <path d="M3 18.200L-2 17.400M3.500 19.200L-1.500 20.600" fill="none" strokeWidth="0.600" />
    </g>
  </Svg>
);

export const Shrimp = ({ className, name }: Props) => (
  <Svg viewBox="-12 -6 74 44" className={className} name={name}>
    <path d="M11 12C2 8 -4 2 -10 -3M12 14C5 6 0 -2 -4 -5" fill="none" stroke={ink} strokeWidth="1" />
    <path d="M15 26l-3 8M21 27l-1 8M27 27l1 8M33 26l3 7" fill="none" stroke={ink} strokeWidth="1.800" />
    <path d="M12 15C20 7 34 7 43 15C49 20 50 27 46 30" fill="none" stroke={ink} strokeWidth="13" />
    <path d="M12 15C20 7 34 7 43 15C49 20 50 27 46 30" fill="none" stroke={red} strokeWidth="9.500" />
    <path d="M24 9L25 21M31 9L32 21M38 12L38 23" stroke={ink} strokeWidth="1.200" />
    <path d="M44 30L56 24L58 32L50 37Z" fill={red} stroke={ink} strokeWidth="1.400" />
    <Eye x={12} y={12} r={2.600} w={1} />
  </Svg>
);

export function HeroAnimals() {
  const root = useRef<HTMLDivElement>(null);
  const still = useStill();
  useEffect(() => (still ? undefined : lifeOf(root.current)), [still]);
  // drawn far to near: the manta behind the shark, the small ones in front of it, so a pass reads as depth
  return (
    <div ref={root} className="absolute inset-0">
      <div className="absolute inset-0 overflow-hidden">
        <div className="sea-drift absolute inset-0 hidden [animation-duration:40s] [animation-delay:-30s] md:block">
          <Manta name="manta" className="bottom-[56%] left-[55%] w-28 opacity-90 -scale-x-100" />
        </div>
        <div className="sea-drift absolute inset-0 [animation-duration:52s] [animation-delay:-14s]">
          <Shark name="shark" className="bottom-[17%] left-[40%] h-[80%] w-auto -scale-x-100" />
        </div>
        <div className="sea-drift absolute inset-0 hidden [animation-duration:28s] [animation-delay:-5s] md:block">
          <Pufferfish name="puffer" className="bottom-[46%] left-[25%] w-14 -scale-x-100" />
        </div>
        <Jellyfish name="jelly" className="sea-jelly bottom-[38%] left-[72%] w-9 md:w-14" />
        <Seahorse name="seahorse" className="sea-float bottom-[34%] left-[54%] hidden w-12 md:block" />
      </div>
      {/* the otter floats on the surface, above the top of the water, so it is outside the clipped box */}
      <Otter name="otter" className="sea-float -top-9 left-[42%] w-20 md:-top-14 md:left-[22%] md:w-32" />
      {/* in front of the sand and plants, which are drawn after this */}
      <div className="absolute inset-0 z-10">
        <Shrimp name="shrimp" className="sea-scuttle bottom-2 left-[66%] w-14 md:bottom-4 md:w-28" />
      </div>
    </div>
  );
}

/**
 * The animals notice each other and the water. The shark is the one the others watch: the pufferfish swells and swims
 * off, the seahorse and jellyfish are pushed aside by its wake, the manta lifts, the shrimp ducks out of sight and the
 * otter lifts its head as it passes under; the plants lean away from it and it leaves bubbles. Pointing at or tapping an
 * animal makes it do the same. It only sets the `translate`, `scale`, `rotate` and `opacity` properties, which sit beside the
 * `transform` the drifting and bobbing animations use, so the two never fight. Decoration: not for keyboards or readers.
 */
type Pose = { x: number; y: number; sx: number; sy: number; r: number; o: number };
const rest = (): Pose => ({ x: 0, y: 0, sx: 1, sy: 1, r: 0, o: 1 });
const flipped = new Set(['shark', 'manta', 'puffer']);
const names = ['shark', 'manta', 'puffer', 'jelly', 'seahorse', 'otter', 'shrimp'] as const;

function lifeOf(root: HTMLDivElement | null) {
  const section = root?.closest('section');
  if (!root || !section) return;
  const el = Object.fromEntries(names.map((n) => [n, root.querySelector<SVGElement>(`[data-animal=${n}]`)])) as Record<(typeof names)[number], SVGElement | null>;
  const pose = Object.fromEntries(names.map((n) => [n, rest()])) as Record<(typeof names)[number], Pose>;
  const poked: Record<string, number> = {}; // animal -> until when a visitor has set it off
  const plants = [...section.querySelectorAll<SVGElement>('.sea-sway')].map((e) => ({ e, r: 0 }));
  if (el.shrimp) el.shrimp.style.transformOrigin = '50% 100%';

  const off: (() => void)[] = [];
  for (const n of names) {
    const e = el[n];
    if (!e) continue;
    const poke = () => {
      poked[n] = performance.now() + 2200;
      if (n === 'shark') bubbles(6);
    };
    e.addEventListener('pointerenter', poke);
    e.addEventListener('pointerdown', poke);
    off.push(() => e.removeEventListener('pointerenter', poke), () => e.removeEventListener('pointerdown', poke));
  }

  let head = { x: 0, y: 0 };
  let box = root.getBoundingClientRect();
  const bubbles = (count: number) => {
    if (root.querySelectorAll('.ha-bubble').length > 14) return;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('span');
      const size = 4 + Math.random() * 5;
      b.className = 'ha-bubble pointer-events-none absolute rounded-full border border-white/70';
      b.style.cssText = `left:${head.x - box.left + Math.random() * 14 - 7}px;top:${head.y - box.top + Math.random() * 8}px;width:${size}px;height:${size}px;animation-delay:${i * 0.12}s`;
      b.addEventListener('animationend', () => b.remove());
      root.append(b);
    }
  };

  // the pointer slides the depth layers: -1 at the left edge of the page, 1 at the right
  let aim = 0;
  let px = 0;
  const onMove = (e: PointerEvent) => (aim = (e.clientX / window.innerWidth) * 2 - 1);
  section.addEventListener('pointermove', onMove);
  off.push(() => section.removeEventListener('pointermove', onMove));

  let visible = true;
  const watch = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  watch.observe(section);

  let last = 0;
  let nextBubble = 0;
  let raf = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || section.dataset.paused === 'true') return;

    px += (aim - px) * (1 - Math.exp(-dt * 3));
    section.style.setProperty('--px', px.toFixed(3));

    // read everything first, then write everything
    box = root.getBoundingClientRect();
    const rect = (e: SVGElement | null) => e?.getBoundingClientRect();
    const sharkBox = rect(el.shark);
    if (!sharkBox) return;
    head = { x: sharkBox.right - sharkBox.width * 0.12, y: sharkBox.top + sharkBox.height * 0.55 };
    const W = box.width;
    const H = box.height;
    const rects = Object.fromEntries(names.map((n) => [n, rect(el[n])]));
    const seen = (n: (typeof names)[number], range: number, flat = false) => {
      const r = rects[n];
      if (!r || r.width === 0) return { k: 0, dir: 1 };
      const dx = r.left + r.width / 2 - pose[n].x - head.x;
      const dy = flat ? 0 : r.top + r.height / 2 - pose[n].y - head.y;
      const k = Math.max(0, 1 - Math.hypot(dx, dy * 2) / range);
      return { k: Math.max(k, (poked[n] ?? 0) > now ? 1 : 0), dir: dx < 0 ? -1 : 1 };
    };

    const goal: Record<(typeof names)[number], Pose> = Object.fromEntries(names.map((n) => [n, rest()])) as Record<(typeof names)[number], Pose>;
    let s = seen('puffer', 0.22 * W);
    goal.puffer = { ...rest(), x: s.dir * 0.12 * W * s.k, y: -0.07 * H * s.k, sx: 1 + 0.45 * s.k, sy: 1 + 0.45 * s.k };
    s = seen('seahorse', 0.18 * W);
    goal.seahorse = { ...rest(), x: s.dir * 0.07 * W * s.k, r: -s.dir * 10 * s.k };
    s = seen('jelly', 0.24 * W);
    goal.jelly = { ...rest(), x: s.dir * 0.05 * W * s.k, y: -0.03 * H * s.k, sx: 1 + 0.1 * s.k, sy: 1 - 0.08 * s.k };
    s = seen('manta', 0.25 * W);
    goal.manta = { ...rest(), y: -0.05 * H * s.k };
    s = seen('shrimp', 0.2 * W, true);
    goal.shrimp = { ...rest(), sx: 1 - 0.85 * s.k, sy: 1 - 0.85 * s.k, o: 1 - Math.min(1, s.k * 1.6) };
    s = seen('otter', 0.16 * W, true);
    goal.otter = { ...rest(), y: -5 * s.k, r: -5 * s.k };

    // the wind stirs the water too, softly: the otter on the surface most, the plants and the drifters a little
    const wind = parseFloat(section.style.getPropertyValue('--wind')) || 0;
    goal.otter.x += wind * 26;
    goal.jelly.x += wind * 0.03 * W;
    goal.seahorse.r += wind * 12;

    const ease = 1 - Math.exp(-dt * 4);
    for (const n of names) {
      const p = pose[n];
      const g = goal[n];
      p.x += (g.x - p.x) * ease;
      p.y += (g.y - p.y) * ease;
      p.sx += (g.sx - p.sx) * ease;
      p.sy += (g.sy - p.sy) * ease;
      p.r += (g.r - p.r) * ease;
      p.o += (g.o - p.o) * ease;
      const e = el[n];
      if (!e) continue;
      e.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
      // the shark, manta and pufferfish are drawn facing left and flipped by `-scale-x-100`, which is this same property
      e.style.scale = `${((flipped.has(n) ? -1 : 1) * p.sx).toFixed(3)} ${p.sy.toFixed(3)}`;
      e.style.rotate = `${p.r.toFixed(2)}deg`;
      e.style.opacity = n === 'manta' ? String(0.9 * p.o) : p.o.toFixed(2);
    }
    // the plants lean away from the shark as it passes, then sway back
    for (const plant of plants) {
      const r = plant.e.getBoundingClientRect();
      const dx = r.left + r.width / 2 - head.x;
      const k = Math.max(0, 1 - Math.abs(dx) / (0.2 * W));
      plant.r += ((dx < 0 ? -1 : 1) * 9 * k + wind * 16 - plant.r) * ease;
      plant.e.style.rotate = `${plant.r.toFixed(2)}deg`;
    }
    if (now > nextBubble && sharkBox.right > box.left && sharkBox.left < box.right) {
      bubbles(1);
      nextBubble = now + 900;
    }
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    off.forEach((f) => f());
    root.querySelectorAll('.ha-bubble').forEach((b) => b.remove());
    plants.forEach((p) => (p.e.style.rotate = ''));
    // back to rest, or one caught mid-fright would stay shrunken or unseen
    names.forEach((n) => ['translate', 'scale', 'rotate', 'opacity'].forEach((p) => el[n]?.style.removeProperty(p)));
    section.style.removeProperty('--px');
  };
}
