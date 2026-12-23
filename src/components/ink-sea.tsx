'use client';
import { useEffect, useRef } from 'react';
import { musicLevel } from './beat';

/**
 * The woodblock sea on the Events page: three waves with foam, fish-scale water, koi and a sun (a moon at night).
 * It rises with the voice on `analyser`, with the site's music, or while it is `rough` (the lucky wheel is turning); a tap on the water makes rings and turns the fish nearby.
 * Decoration only. Holds still under reduced motion or the footer's "Reduce motion".
 */
export function InkSea({ analyser, rough = false }: { analyser?: React.RefObject<AnalyserNode | null>; rough?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const storm = useRef(rough);
  useEffect(() => {
    storm.current = rough;
  }, [rough]);

  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const samples = new Uint8Array(2048);
    let width = 0, height = 0, t = 0, level = 0, frame = 0, tick = 0, last = 0, seen = true;
    let colour: Record<string, string> = {};
    let rings: { x: number; y: number; r: number; a: number }[] = [];
    const fish = [{ x: 0.15, y: 0.6, v: 0.0014, tone: 'red' }, { x: 0.68, y: 0.74, v: -0.0011, tone: 'gold' }, { x: 0.45, y: 0.88, v: 0.0009, tone: 'foam' }];

    const resize = () => {
      const scale = Math.min(devicePixelRatio || 1, 2);
      width = c.clientWidth;
      height = c.clientHeight;
      c.width = width * scale;
      c.height = height * scale;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      tick = 0; // resizing wipes the picture, so a sea held still is drawn again at once
    };
    const watched = new ResizeObserver(resize);
    watched.observe(c);

    const wave = (base: number, amp: number, fill: string, speed: number, shift: number) => {
      g.beginPath();
      g.moveTo(0, height);
      for (let x = 0; x <= width + 6; x += 6) g.lineTo(x, base - Math.sin(x / 46 + t * speed + shift) * amp - Math.sin(x / 19 + t * speed * 1.7) * amp * 0.3);
      g.lineTo(width, height);
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = colour.foam;
      g.lineWidth = 2.5;
      g.stroke();
    };
    const dot = (x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    const koi = (x: number, y: number, way: number, fill: string) => {
      g.save();
      g.translate(x, y);
      g.scale(way, 1);
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(19, 0);
      g.quadraticCurveTo(6, -11, -13, -2);
      g.lineTo(-27, -10);
      g.quadraticCurveTo(-21, 0, -27, 10);
      g.lineTo(-13, 2);
      g.quadraticCurveTo(6, 11, 19, 0);
      g.fill();
      g.beginPath();
      g.moveTo(2, -7);
      g.lineTo(-7, -13);
      g.lineTo(-6, -6);
      g.fill();
      g.fillStyle = colour.ink;
      dot(11, -2, 1.7);
      g.restore();
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // 60 pictures a second at most, so a fast screen does not run the sea twice as fast
      if (!width || !seen || now - last < 15) return;
      last = now;
      // the theme can change at any time; once every half second is often enough to notice
      if (tick++ % 30 === 0) {
        const style = getComputedStyle(c);
        colour = Object.fromEntries(['sun', 'far', 'mid', 'near', 'foam', 'red', 'gold', 'ink'].map((n) => [n, style.getPropertyValue(`--sea-${n}`)]));
      }
      const still = reduced.matches || document.documentElement.hasAttribute('data-still');
      // held still: nothing changes but the theme, which needs no 60 pictures a second
      if (still && tick % 30 !== 1) return;
      let heard = Math.max(storm.current ? 0.4 : 0, musicLevel() * 0.8);
      if (!still && analyser?.current) {
        analyser.current.getByteTimeDomainData(samples);
        let sum = 0;
        for (const v of samples) sum += ((v - 128) / 128) ** 2;
        heard = Math.min(1, Math.sqrt(sum / samples.length) * 7);
      }
      level = still ? 0 : level + (heard - level) * 0.2;
      if (still) rings = [];
      else t += 0.018;

      g.clearRect(0, 0, width, height);
      g.fillStyle = colour.sun;
      dot(width * 0.83, height * 0.2 - level * 22, 30);
      const amp = Math.min(height * 0.05, 10) + level * 34;
      wave(height * 0.48, amp * 0.7, colour.far, 1, 2);
      wave(height * 0.6, amp, colour.mid, 1.4, 0);
      g.fillStyle = colour.foam;
      for (let x = (t * 26) % 92; x < width; x += 92) for (let k = 0; k < 5; k++) dot(x + k * 7, height * 0.6 - amp - 4 + k * k * 1.1, Math.max(1, 5 - k) * (0.6 + level));
      wave(height * 0.76, amp * 0.6, colour.near, 1.9, 4);
      g.strokeStyle = colour.foam;
      g.lineWidth = 1.2;
      g.globalAlpha = 0.45;
      for (let row = 0; row < Math.max(4, (height * 0.22) / 16); row++)
        for (let x = (row % 2) * 18; x < width + 36; x += 36)
          for (const r of [17, 11, 5]) {
            g.beginPath();
            g.arc(x, height * 0.78 + row * 16 + 16, r, Math.PI, 0);
            g.stroke();
          }
      g.globalAlpha = 1;
      for (const f of fish) {
        if (!still) f.x = (f.x + f.v * (1 + level * 5) + 1.2) % 1.2;
        const leap = still ? 0 : level * 46 * Math.abs(Math.sin(t * 4 + f.y * 9));
        koi((f.x - 0.1) * width, height * f.y - leap, Math.sign(f.v), colour[f.tone]);
      }
      rings = rings.filter((r) => r.a > 0.03);
      g.strokeStyle = colour.foam;
      g.lineWidth = 2;
      for (const ring of rings) {
        ring.r += 1.8;
        ring.a *= 0.95;
        g.globalAlpha = ring.a;
        g.beginPath();
        g.ellipse(ring.x, ring.y, ring.r * 1.6, ring.r * 0.6, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    const tap = (e: PointerEvent) => {
      const box = c.getBoundingClientRect();
      const x = e.clientX - box.left;
      rings.push({ x, y: e.clientY - box.top, r: 4, a: 1 });
      for (const f of fish) if (Math.abs((f.x - 0.1) * width - x) < 80) f.v = -f.v;
    };
    c.addEventListener('pointerdown', tap);
    // scrolled away, there is nothing to draw
    const view = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    view.observe(c);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      watched.disconnect();
      view.disconnect();
      c.removeEventListener('pointerdown', tap);
    };
  }, [analyser]);

  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />;
}
