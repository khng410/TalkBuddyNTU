'use client';
import { useState } from 'react';
import { SeaAnimal } from '@/components/animals';
import { Branch, Cloud, Fan, Fish, Wave, Weed } from '@/components/ocean-scene';
import { DeepDetail, FloorDetail, SkyDetail } from '@/components/wheel-scenery';
import type { Rarity } from '@/lib/rarity';

/** What the wheel is doing, which the sea answers: waiting, turning, or showing what was won. */
export type Phase = 'idle' | 'spin' | 'win';

/** Pressing the water lets a handful of bubbles go from that spot. Decoration, so no keyboard route. */
function usePops() {
  const [pops, setPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const [scare, setScare] = useState(0);
  const press = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    const box = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setPops((p) => [...p.slice(-3), { id, x: e.clientX - box.left, y: e.clientY - box.top }]);
    setScare((n) => n + 1);
    setTimeout(() => setPops((p) => p.filter((q) => q.id !== id)), 1100);
  };
  const bubbles = pops.map((p) => (
    <span key={p.id} aria-hidden="true" className="pointer-events-none absolute z-20" style={{ left: p.x, top: p.y }}>
      {[-22, -9, 4, 16, 26].map((dx, i) => (
        <span key={dx} className="ws-pop absolute block rounded-full border border-white/80 bg-white/25" style={{ '--dx': `${dx}px`, '--rise': `${34 + i * 9}px`, width: 6 + (i % 3) * 3, height: 6 + (i % 3) * 3, animationDelay: `${i * 40}ms` } as React.CSSProperties} />
      ))}
    </span>
  ));
  return { press, bubbles, scare };
}

/** A fish that darts off when the water is pressed. Its own drift keeps going underneath. */
function Shy({ scare, className, colour, dir }: { scare: number; className: string; colour: string; dir: 1 | -1 }) {
  return (
    <span key={scare} className={`ws-dart absolute ${className}`} style={{ '--dx': `${dir * 2.6}rem`, '--dy': '-0.9rem' } as React.CSSProperties}>
      <Fish className="inset-0 size-full" colour={colour} />
    </span>
  );
}

/** Who visits the water for a win: the better the prize, the bigger the visitor. Keyed by the win so each one comes anew. */
function Guests({ rarity }: { rarity: Rarity }) {
  const rank = ['normal', 'rare', 'epic', 'legendary', 'mythic'].indexOf(rarity);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[var(--line)] bottom-0 z-10 overflow-hidden">
      {rank >= 1 &&
        [0, 1, 2, 3].map((i) => (
          <span key={i} className="ws-cross absolute block aspect-[40/24] w-7" style={{ top: `${22 + (i % 2) * 16}%`, animationDelay: `${i * 0.25}s` }}>
            <Fish className="inset-0 size-full -scale-x-100" colour={i % 2 ? '#ffb627' : '#ff8f73'} />
          </span>
        ))}
      {rank >= 2 && <SeaAnimal kind="turtle" className="ws-cross absolute top-[52%] w-14 text-[#24455c] [animation-duration:5.5s]" />}
      {rank >= 3 && (
        <span className="ws-leap absolute top-[-3.2rem] block aspect-[40/24] w-16">
          <Fish className="inset-0 size-full -scale-x-100" colour="#ffb627" />
        </span>
      )}
      {rank >= 4 && <SeaAnimal kind="whale" className="ws-cross absolute top-[34%] w-36 text-[#24455c] [animation-duration:8s]" />}
    </div>
  );
}

/**
 * The top of the stage: sky with the sun and clouds, the sea below it, and the wheel (the children) standing in the
 * waterline. Pressing the water makes bubbles and scares the fish; spinning stirs the bubbles and the light; a win
 * brings a visitor from the deep (see Guests).
 */
export function SeaField({ phase, rarity, win, gust, children }: { phase: Phase; rarity: Rarity | null; win: number; gust: number; children: React.ReactNode }) {
  const { press, bubbles, scare } = usePops();
  return (
    <div data-phase={phase} onPointerDown={press} className="ws relative h-[calc(var(--room)+var(--w)+1.25rem)] touch-manipulation overflow-hidden [--line:calc(var(--room)+var(--w)*0.42)] [--room:8rem] [--w:min(72vw,22rem)]">
      {/* sky */}
      <div aria-hidden="true" data-sky className="absolute inset-x-0 top-0 h-[var(--line)] overflow-hidden bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)]">
        <SkyDetail />
        <span className="sea-sun sea-glow dp-far absolute top-5 right-[8%] size-10 rounded-full bg-[var(--sun)] sm:size-14" />
        <div className="sea-drift absolute inset-0 [animation-duration:60s]">
          <Cloud className="dp-mid top-8 left-[10%] w-24 opacity-90" />
        </div>
        <div className="sea-drift absolute inset-0 [animation-delay:-35s] [animation-duration:85s]">
          <Cloud className="dp-far top-16 left-[60%] w-16 opacity-70" />
        </div>
        {/* a gust: three streaks of wind cross the sky, one after the other */}
        {gust > 0 && (
          <div key={gust} className="pointer-events-none absolute inset-0">
            {[0, 1, 2].map((i) => (
              <svg key={i} viewBox="0 0 80 14" className="ws-gust absolute w-24 fill-none" stroke="#4f9fc0" strokeWidth="2.5" strokeLinecap="round" style={{ top: `${18 + i * 17}%`, animationDelay: `${i * 0.2}s` }}>
                <path d="M2 9h56q18 0 18-5q0-3-4-3" />
              </svg>
            ))}
          </div>
        )}
      </div>
      {/* the sea, its light and what swims in it */}
      <div aria-hidden="true" className="absolute inset-x-0 top-[var(--line)] bottom-0 overflow-hidden bg-linear-to-b from-[var(--sea-top)] to-[color-mix(in_srgb,var(--sea-top)_45%,var(--sea-deep))]">
        <DeepDetail />
        {[12, 38, 66, 86].map((left, i) => (
          <span key={left} className="dp-ray absolute -top-4 h-full w-10 -skew-x-12 bg-linear-to-b from-white/20 to-transparent" style={{ left: `${left}%`, animationDelay: `${-i * 1.7}s` }} />
        ))}
        {[6, 24, 78, 93].map((left, i) => (
          <span key={left} className="sea-bubble absolute bottom-2 rounded-full border border-white/60" style={{ left: `${left}%`, width: 6 + (i % 3) * 4, height: 6 + (i % 3) * 4, animationDelay: `${-i * 2.3}s` }} />
        ))}
        <div className="sea-drift absolute inset-0 [animation-duration:34s]">
          <Shy scare={scare} className="top-[22%] left-[58%] w-9 -scale-x-100" colour="#ffb627" dir={1} />
          <Shy scare={scare} className="top-[58%] left-[16%] w-7 -scale-x-100" colour="#ff8f73" dir={-1} />
        </div>
        <div className="sea-drift absolute inset-0 [animation-delay:-8s] [animation-duration:46s]">
          <Shy scare={scare} className="top-[40%] left-[40%] w-6 -scale-x-100" colour="#ffd166" dir={-1} />
        </div>
      </div>
      <Wave className="sea-wave top-[calc(var(--line)-1.45rem)] z-[5]" fill="var(--sea-top)" />
      {win > 0 && rarity && <Guests key={win} rarity={rarity} />}
      {win > 0 && rarity && ['epic', 'legendary', 'mythic'].includes(rarity) && (
        <div key={`star-${win}`} aria-hidden="true" className="sea-night pointer-events-none absolute inset-x-0 top-0 h-[var(--line)] overflow-hidden">
          {Array.from({ length: ['epic', 'legendary', 'mythic'].indexOf(rarity) + 1 }, (_, i) => (
            <span key={i} className="ws-star" style={{ left: `${62 + i * 14}%`, top: `${8 + i * 12}%`, animationDelay: `${i * 0.35}s` }} />
          ))}
        </div>
      )}

      {children}

      {/* in front of the wheel: the water over its lower half */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[var(--line)] bottom-0 z-20 bg-[var(--sea-top)]/12" />
      {bubbles}
    </div>
  );
}

/** The foot of the stage: deeper water, sand with weed and a crab that scuttles about. Pressing it blows bubbles too. */
export function SeaFloor({ phase, children }: { phase: Phase; children: React.ReactNode }) {
  const { press, bubbles } = usePops();
  const [hop, setHop] = useState(0);
  return (
    <div data-phase={phase} onPointerDown={(e) => { press(e); if ((e.target as HTMLElement).closest('[data-crab]')) setHop((n) => n + 1); }} className="ws relative isolate overflow-hidden bg-linear-to-b from-[color-mix(in_srgb,var(--sea-top)_45%,var(--sea-deep))] to-[var(--sea-deep)] px-3 pt-4 pb-20 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-20">
        <div className="absolute inset-x-[-10%] bottom-[-2rem] h-14 rounded-[50%] bg-[var(--sand)]" />
        <Weed className="bottom-4 left-[3%] h-16 w-auto" delay="0s" />
        <Weed className="right-[4%] bottom-4 h-20 w-auto" delay="-2s" />
        <Fan className="bottom-3 left-[12%] w-10" colour="#ff7a8a" delay="-1s" />
        <Branch className="right-[14%] bottom-3 w-9" colour="#ff9b6a" delay="-3s" />
        <FloorDetail />
        <div className="sea-scuttle absolute bottom-1 left-[34%]" data-crab>
          <span key={hop} className={`pointer-events-auto block ${hop ? 'gio-hop' : ''}`}>
            <SeaAnimal kind="crab" className="w-10 text-[#24455c]" />
          </span>
        </div>
      </div>
      {children}
      {bubbles}
    </div>
  );
}
