'use client';
import { useEffect, useRef } from 'react';
import { useStill } from './still';

/** How long one flight takes; the wheel turns for just as long. */
export const FLIGHT_MS = 7000;
const JOINTS = 72;

/*
 * Her way, as [x, y] in wheel radii from the wheel's middle, always behind it. It is a closed loop that starts and ends where
 * she rests: head above the left shoulder, body wound behind the wheel. From there she circles the wheel once, climbs
 * into the sky and out of sight, and comes down on the right into the same pose (tests/dragon.test.ts).
 */
const WAY: [number, number][] = [
  [-0.42, -1.27], [0.4, -1.3], [1.15, -0.85], [1.25, 0.05], [0.65, 0.7], [-0.45, 0.75], [-1.25, 0.2], [-1.1, -0.75], [-0.2, -1.3],
  [0.55, -1.85], [0.3, -2.7], [-0.2, -3.6], [0.6, -4.3], [1.5, -3.6], [1.25, -2.5], [1.5, -1.5], [1.42, -0.65],
  [1.32, 0], [0.7, 0.6], [-0.4, 0.65], [-1.22, 0.15], [-1.16, -0.75],
];
type Spot = { x: number; y: number };

/** The loop as evenly spaced spots, so that a step along the list is the same distance everywhere. */
const STEP = 0.02;
export const LOOP: Spot[] = (() => {
  const rough: Spot[] = [];
  const n = WAY.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => WAY[(i + k + n) % n]);
    for (let k = 0; k < 60; k++) {
      const t = k / 60;
      const at = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      rough.push({ x: at(0), y: at(1) });
    }
  }
  const even = [rough[0]];
  let left = STEP;
  for (let i = 1; i < rough.length; i++) {
    left -= Math.hypot(rough[i].x - rough[i - 1].x, rough[i].y - rough[i - 1].y);
    if (left <= 0) {
      even.push(rough[i]);
      left += STEP;
    }
  }
  return even;
})();
/** Her length in steps of the loop. */
export const LENGTH = Math.round(5.3 / STEP);
const spot = (i: number): Spot => {
  const n = LOOP.length;
  const whole = Math.floor(i);
  const [p, q] = [LOOP[((whole % n) + n) % n], LOOP[(((whole + 1) % n) + n) % n]];
  return { x: p.x + (q.x - p.x) * (i - whole), y: p.y + (q.y - p.y) * (i - whole) };
};

const INK = '#1d1a17';
const JADE = '#3f8f73';
const MOSS = '#215f4d';
const GOLD = '#e2a336';
const CREAM = '#f4ead3';
const RED = '#c0412a';

type G = CanvasRenderingContext2D;
const shape = (g: G, d: string, fill: string | null, line = 1.8) => {
  const p = new Path2D(d);
  if (fill) {
    g.fillStyle = fill;
    g.fill(p);
  }
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke(p);
};
/** A long hair: ink with a coloured core. */
const hair = (g: G, d: string, colour: string, width: number) => {
  const p = new Path2D(d);
  g.strokeStyle = INK;
  g.lineWidth = width + 2;
  g.stroke(p);
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.stroke(p);
};

/** One leg, hanging from 0,0 while she faces right: a thick thigh, a flame at the knee and four gold claws. */
function leg(g: G, swing: number, far: boolean) {
  g.save();
  g.rotate(swing);
  shape(g, 'M-6 12C-18 8-26 12-34 6C-28 18-20 20-26 26C-16 24-10 24-4 18z', RED);
  shape(g, 'M-13-8C-16 8-10 20 6 23L20 24C22 20 20 16 16 15C10 14 9 6 13-8z', far ? MOSS : JADE);
  for (const [x, y, r] of [[8, 25, 1.25], [15, 25, 0.8], [20, 22, 0.35], [20, 17, -0.15]]) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    shape(g, 'M-2-3.500C5-5 11-2 14 4C9 2 4 3-1 3.500z', GOLD, 1.4);
    g.restore();
  }
  g.restore();
}

/** Her head, facing right with the neck at 0,0: antlers, mane, whiskers, and jaws open. `t` moves the hair. */
function head(g: G, t: number) {
  const s = Math.sin(t * 2.4) * 4;
  const c = Math.cos(t * 2) * 4;
  // the mane streams back in flames
  shape(g, `M6-22C-14-34-34-32-58-${40 + s}C-46-28-40-24-54-20C-66-18-74-18-84-${12 + c}C-66-6-58-6-66 0C-74 6-78 8-88 ${16 + s}C-68 16-58 12-60 18C-62 26-66 30-70 ${40 + c}C-48 34-30 32-12 22C4 14 8-6 6-22z`, RED);
  shape(g, `M-4-14C-20-20-34-20-48-${24 + s}M-8-2C-26-4-44-2-60 ${2 + c}M-8 10C-24 14-36 18-48 ${26 + s}`, null, 1.5);
  // antlers, the far one first
  for (const [x, y, k] of [[14, -2, 0.86], [0, 0, 1]]) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    shape(g, 'M8-22C2-38-10-46-30-50C-36-52-42-56-46-62C-46-50-38-44-28-42C-34-38-40-38-46-40C-40-32-30-32-20-36C-10-32-4-26-2-18z', GOLD);
    g.restore();
  }
  // lower jaw, mouth and tongue
  shape(g, 'M4 6C20 14 40 20 58 17C64 16 68 20 64 25C52 36 24 36 2 22z', JADE);
  shape(g, 'M12 2L64-2C62 8 62 14 58 18C40 21 24 16 12 8z', '#7d2318', 1.4);
  shape(g, `M20 9C32 8 44 8 54 ${12 + s / 3}C46 18 30 17 20 9z`, RED, 1.2);
  for (const x of [30, 39, 48]) shape(g, `M${x} 17.500l3-7l3.500 7z`, CREAM, 1);
  shape(g, 'M55 18C55 10 58 5 62 2C63 9 63 14 61 18z', CREAM, 1.2);
  // beard
  shape(g, `M6 24C2 36-6 42-16 ${50 + s}C0 50 8 46 14 40C14 48 10 54 4 ${62 + c}C20 56 30 46 32 34z`, RED);
  // skull and snout
  shape(g, 'M-8 14C-14-4-8-24 10-29C20-32 30-29 36-24C44-27 54-25 60-20C68-24 79-18 78-8C78-2 73 2 66 2C52 0 40 2 26 4C20 12 6 18-8 14z', JADE);
  for (const [x, h] of [[34, 6], [43, 6], [52, 6]]) shape(g, `M${x} 1.500l3 ${h}l4-${h + 0.5}z`, CREAM, 1);
  shape(g, 'M62 1C63 8 66 13 71 16C72 10 73 5 72 0z', CREAM, 1.2);
  shape(g, 'M64-10C66-15 73-15 74-10C71-8 67-7 64-10z', INK, 1);
  shape(g, 'M44-19C48-22 53-21 57-17M46-12C50-14 54-13 57-10', null, 1.4);
  // cheek frill
  shape(g, 'M10 12C2 18-8 18-18 28C-16 16-12 12-22 10C-12 6-8 2-14-6C-2-4 8 2 10 12z', GOLD);
  // a fierce eye under a flaming brow
  shape(g, 'M20-14C26-21 35-20 40-13C34-9 26-9 20-14z', CREAM, 1.6);
  g.fillStyle = INK;
  g.beginPath();
  g.ellipse(32.5, -14.5, 2.6, 4, 0, 0, Math.PI * 2);
  g.fill();
  shape(g, 'M43-16C36-22 28-24 20-20C14-22 6-28 0-36C2-24 6-16 16-13C22-19 34-20 43-16z', RED, 1.5);
  // whiskers
  hair(g, `M70 0C88 ${10 + s} 84 34 60 ${44 + c}S30 ${60 + s} 22 ${76 + c}`, GOLD, 2.6);
  hair(g, `M72-14C92-${22 + s} 96-44 80-${58 + c}S62-${72 + s} 66-${86 + c}`, GOLD, 2.6);
}

/**
 * The dragon of the lucky wheel. She rests wound behind it, breathing; each time `flying` turns true she circles it, flies
 * up into the sky and comes back down to rest. Her place and size come from `wheel`. Decoration only; without motion she
 * keeps her resting pose.
 */
export function Dragon({ flying, wheel }: { flying: boolean; wheel: React.RefObject<HTMLElement | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const took = useRef(-1); // when this flight began
  const still = useStill();

  useEffect(() => {
    if (flying) took.current = performance.now();
  }, [flying]);

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    let frame = 0, seen = true, width = 0, height = 0, cx = 0, cy = 0, R = 0, t = 0, drawn = 0;

    const draw = (now: number) => {
      g.clearRect(0, 0, width, height);
      if (!R) return;
      const k = still || took.current < 0 ? 1 : Math.min(1, (now - took.current) / FLIGHT_MS);
      const lead = LOOP.length * (k * k * k * (k * (k * 6 - 15) + 10));
      const stormy = Math.sin(Math.PI * k);
      // her own clock, a little quicker in flight. It is added up frame by frame: multiplying the time by a changing speed
      // would make her jump, and more the longer the page has been open
      if (!still) t += Math.min(0.05, (now - drawn) / 1000) * (1 + stormy * 0.4);
      drawn = now;

      // her spine, tail first
      const raw = Array.from({ length: JOINTS }, (_, i) => {
        const u = i / (JOINTS - 1);
        const at = lead - LENGTH * (1 - u);
        const p = spot(at);
        const q = spot(at + 3);
        const o = spot(at - 3);
        const long = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        const sway = Math.sin(i * 0.2 - t * 1.1) * 0.028 * (1 - u * 0.7);
        return { x: cx + (p.x - ((q.y - o.y) / long) * sway) * R, y: cy + (p.y + ((q.x - o.x) / long) * sway) * R };
      });
      const spine = raw.map((p, i) => {
        const [q, o] = [raw[Math.min(JOINTS - 1, i + 1)], raw[Math.max(0, i - 1)]];
        const long = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        const [tx, ty] = [(q.x - o.x) / long, (q.y - o.y) / long];
        const u = i / (JOINTS - 1);
        // thin at the tail, full in the middle, a little slimmer at the neck
        const w = R * 0.26 * Math.min(1, 0.1 + u * 2.4) * (u > 0.8 ? 1 - (u - 0.8) * 1.1 : 1);
        // she keeps her back up whichever way she goes: 1 heading right, -1 heading left, turning over in between
        return { ...p, tx, ty, w, roll: Math.max(-1, Math.min(1, tx * 2.5)) };
      });
      type Joint = (typeof spine)[number];
      /** The place `off` body widths out from the spine, towards her back. */
      const out = (p: Joint, off: number): [number, number] => [p.x + p.ty * p.w * off, p.y - p.tx * p.w * off];
      const strip = (part: Joint[], from: (p: Joint) => number, to: (p: Joint) => number) => {
        g.beginPath();
        part.forEach((p) => g.lineTo(...out(p, from(p))));
        [...part].reverse().forEach((p) => g.lineTo(...out(p, to(p))));
        g.closePath();
        g.fill();
      };
      const limb = (i: number, far: boolean) => {
        const p = spine[i];
        g.save();
        g.translate(...out(p, -0.25 * p.roll));
        g.rotate(Math.atan2(p.ty, p.tx) + (far ? 0.35 : 0) * Math.sign(p.roll));
        const size = (p.w / 38) * 1.05;
        g.scale(size, size * (p.roll < 0 ? -1 : 1));
        leg(g, Math.sin(t * 1.1 + i + (far ? 1.6 : 0)) * (0.07 + stormy * 0.1), far);
        g.restore();
      };

      g.lineJoin = g.lineCap = 'round';
      // the tail ends in a flame
      const tail = spine[0];
      g.save();
      g.translate(tail.x, tail.y);
      g.rotate(Math.atan2(tail.ty, tail.tx));
      g.scale(R / 145, R / 145);
      shape(g, 'M6-4C-8-16-22-14-40-24C-32-12-28-8-44-4C-30 0-30 6-40 20C-22 12-8 14 6 4z', RED);
      g.restore();

      for (let i = 0; i < JOINTS - 1; i += 3) {
        const part = spine.slice(i, i + 4);
        if (i === 18 || i === 57) limb(i, true);
        // the flames along her back
        g.fillStyle = RED;
        g.strokeStyle = INK;
        g.lineWidth = 1.6;
        for (let j = 0; j < part.length - 1; j++) {
          const p = part[j];
          const q = part[j + 1];
          const tip = out(p, p.roll * 0.92);
          g.beginPath();
          g.moveTo(...out(p, p.roll * 0.3));
          g.quadraticCurveTo(...out(p, p.roll * 0.75), tip[0] - p.tx * p.w * 0.45, tip[1] - p.ty * p.w * 0.45);
          g.quadraticCurveTo(...out(q, q.roll * 0.7), ...out(q, q.roll * 0.3));
          g.fill();
          g.stroke();
        }
        g.fillStyle = JADE;
        strip(part, () => -0.5, () => 0.5);
        g.fillStyle = GOLD;
        strip(part, (p) => -0.5 * p.roll, (p) => -0.18 * p.roll);
        g.lineWidth = 1.2;
        for (const p of part.slice(0, -1)) {
          // the plates of her belly
          g.strokeStyle = INK;
          g.beginPath();
          g.moveTo(...out(p, -0.5 * p.roll));
          g.lineTo(...out(p, -0.18 * p.roll));
          g.stroke();
          // two rows of scales, open towards the tail
          g.strokeStyle = MOSS;
          for (const row of [0.02, 0.3]) {
            const [x, y] = out(p, row * (Math.abs(p.roll) < 0.4 ? 0.4 : p.roll));
            const a = Math.atan2(p.ty, p.tx);
            g.beginPath();
            g.arc(x, y, p.w * 0.15, a - 1.4, a + 1.4);
            g.stroke();
          }
        }
        g.strokeStyle = INK;
        g.lineWidth = 2;
        for (const side of [-0.5, 0.5]) {
          g.beginPath();
          part.forEach((p) => g.lineTo(...out(p, side)));
          g.stroke();
        }
        if (i === 15 || i === 54) limb(i, false);
      }

      const neck = spine[JOINTS - 1];
      g.save();
      g.translate(neck.x, neck.y);
      // at rest she looks along the top of the wheel, not up the curve of her neck
      g.rotate(Math.atan2(neck.ty, neck.tx) + (0.12 + Math.sin(t * 0.7) * 0.03) * (1 - stormy));
      const size = R * 0.0068;
      g.scale(size, size * (neck.tx < 0 ? -1 : 1));
      head(g, t * 0.7);
      g.restore();
    };

    const measure = () => {
      const at = c.getBoundingClientRect();
      const on = wheel.current?.getBoundingClientRect();
      if (!on) return;
      const scale = Math.min(devicePixelRatio || 1, 2);
      [width, height] = [at.width, at.height];
      R = on.width / 2;
      cx = on.left - at.left + R;
      cy = on.top - at.top + R;
      c.width = width * scale;
      c.height = height * scale;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      draw(performance.now()); // resizing wipes the picture
    };
    const sized = new ResizeObserver(measure);
    sized.observe(c);
    const view = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    view.observe(c);
    let last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // 60 pictures a second at most, and none while she is scrolled away
      if (!seen || now - last < 15) return;
      last = now;
      draw(now);
    };
    if (!still) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      view.disconnect();
    };
  }, [still, wheel]);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] size-full [mask-image:linear-gradient(transparent,black_2.5rem)]" />;
}
