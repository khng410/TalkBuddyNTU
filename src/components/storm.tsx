'use client';
import { useEffect, useRef } from 'react';
import { useStill } from './still';

const CLOUD = '#0a1422';
const EDGE = '#4a6285';
const CREAM = '#f1e6cc';
const GOLD = '#f0c25a';

type Bolt = { born: number; line: [number, number][]; twig: [number, number][] };

/** A crooked line from the clouds down to the sea, and a twig that leaves it halfway. */
function strike(width: number, height: number, born: number): Bolt {
  // beside the wheel rather than behind it, where it would not be seen
  let x = width * (Math.random() < 0.5 ? 0.06 + Math.random() * 0.16 : 0.78 + Math.random() * 0.16);
  const line: [number, number][] = [];
  for (let y = height * 0.06; y < height * 0.52; y += height * (0.035 + Math.random() * 0.03)) {
    line.push([x, y]);
    x += (Math.random() - 0.5) * 46;
  }
  const [bx, by] = line[Math.floor(line.length / 2)];
  const way = Math.random() < 0.5 ? -1 : 1;
  return { born, line, twig: [[bx, by], [bx + way * 22, by + 16], [bx + way * 28, by + 40], [bx + way * 50, by + 58]] };
}

/**
 * The night storm over the lucky wheel while it turns: clouds close in, rain falls in long slanting lines as in the old
 * prints, and lightning strikes. Dark mode only, never without motion, and no sound. Flashes stay a second or more apart,
 * well under the three a second that can harm people. Decoration only.
 */
export function Storm({ on }: { on: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const level = useRef(0); // how far the storm has come, 0 to 1; kept between runs so it can also pass
  const still = useStill();

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    if (still) level.current = 0;
    if (still || (!on && !level.current)) return g.clearRect(0, 0, c.width, c.height);
    const scale = Math.min(devicePixelRatio || 1, 2);
    const [width, height] = [c.clientWidth, c.clientHeight];
    c.width = width * scale;
    c.height = height * scale;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.lineJoin = g.lineCap = 'round';
    const drops = Array.from({ length: Math.min(480, Math.round(width / 1.4)) }, () => ({ x: Math.random() * 1.25, y: Math.random(), long: 34 + Math.random() * 60, fast: 1.5 + Math.random() }));
    const puffs = Array.from({ length: Math.ceil(width / 44) + 2 }, (_, i) => ({ x: i * 44 - 20, r: 30 + ((i * 37) % 23) }));
    let frame = 0, last = performance.now(), bolt: Bolt | null = null, next = last + 550;

    const trace = (line: [number, number][], thick: number) => {
      for (const [colour, extra] of [[CLOUD, 5], [GOLD, 2.4], [CREAM, 0]] as const) {
        g.strokeStyle = colour;
        g.lineWidth = thick + extra;
        g.beginPath();
        line.forEach(([x, y]) => g.lineTo(x, y));
        g.stroke();
      }
    };
    const draw = (now: number) => {
      const past = Math.min(0.05, (now - last) / 1000);
      last = now;
      const night = document.documentElement.classList.contains('dark');
      level.current = Math.max(0, Math.min(1, level.current + (on && night ? past / 0.5 : -past / 0.8)));
      const k = level.current;
      g.clearRect(0, 0, width, height);
      if (!k && !on) return;
      frame = requestAnimationFrame(draw);
      if (!k) return;

      if (on && now > next) {
        bolt = strike(width, height, now);
        next = now + 1050 + Math.random() * 500;
      }
      const lit = bolt ? Math.max(0, 1 - (now - bolt.born) / 420) : 0;
      if (lit) {
        g.globalAlpha = lit * lit * 0.34;
        g.fillStyle = CREAM;
        g.fillRect(0, 0, width, height);
        g.globalAlpha = Math.min(1, lit * 2.5);
        trace(bolt!.twig, 1.6);
        trace(bolt!.line, 3.2);
        g.globalAlpha = 1;
      }
      // two banks of cloud come down over the sky, each a flat shape with one pale line, the nearer one lower
      for (const [low, drift, fill] of [[34, 9, '#132238'], [8, -14, CLOUD]] as const) {
        const y = low - (1 - k) * 110;
        g.beginPath();
        for (const p of puffs) {
          const x = p.x + Math.sin(now / 1400 + p.x) * 3 + drift;
          g.moveTo(x + p.r, y);
          g.arc(x, y, p.r, 0, Math.PI);
        }
        g.strokeStyle = EDGE;
        g.lineWidth = 4;
        g.stroke();
        g.fillStyle = fill;
        g.fill();
        g.fillRect(0, y - 120, width, 121);
      }
      // the rain, over everything
      g.strokeStyle = '#c9d8e4';
      g.lineWidth = 1.6;
      g.globalAlpha = 0.62 * k;
      g.beginPath();
      for (const d of drops) {
        d.y += d.fast * past * 1.5;
        if (d.y > 1.05) {
          d.y -= 1.25;
          d.x = Math.random() * 1.25;
        }
        const [x, y] = [d.x * width - d.y * height * 0.22, d.y * height];
        g.moveTo(x, y);
        g.lineTo(x + d.long * 0.22, y - d.long);
      }
      g.stroke();
      g.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [on, still]);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] size-full" />;
}
