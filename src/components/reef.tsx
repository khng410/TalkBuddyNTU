'use client';
import { useT } from '@/components/lang';
import { useEffect, useRef, useState } from 'react';
import { Lagoon } from './lagoon';
import { LagoonLife } from './lagoon-life';
import { Tap } from './tap';
import { Branch, Fan, Fish, Weed } from './ocean-scene';
import { Shell, Starfish } from './sea-strip';
import { isStill } from './still';
import { Treasure, treasures } from './treasure';

// bubbles: left in per cent, size in pixels, when it starts
const bubbles = [[6, 6, 0], [19, 4, -2.3], [37, 7, -1.1], [63, 5, -3.4], [81, 4, -0.6], [94, 7, -2.8]] as const;
// the school: place inside it in pixels, colour, and which way each one bolts when tapped
const school = [
  [0, 10, '#ffb627', -40, -18],
  [22, 0, '#ff8f73', 10, -30],
  [30, 20, '#7fd1d8', -20, 16],
  [52, 8, '#ff5d8f', 45, -12],
  [60, 26, '#ffb627', 30, 14],
] as const;

const Crab = () => (
  <svg viewBox="0 0 48 32" className="reef-wiggle block w-full" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 22l-9 3l-2 5M15 25l-6 4v3M34 22l9 3l2 5M33 25l6 4v3M13 17L7 11M35 17l6-6" fill="none" stroke="#e5484d" strokeWidth="2.500" />
    <path d="M7 12q-7-2-4-9l3 4l4-4q3 7-3 9zM41 12q7-2 4-9l-3 4l-4-4q-3 7 3 9z" fill="#ff6b5e" />
    <ellipse cx="24" cy="21" rx="13" ry="9" fill="#ff6b5e" />
    <path d="M19 13V9m10 4V9" stroke="#e5484d" strokeWidth="2" />
    <circle cx="19" cy="8" r="2.800" fill="#fff" />
    <circle cx="29" cy="8" r="2.800" fill="#fff" />
    <circle cx="19.500" cy="8" r="1.300" fill="#0b2a42" />
    <circle cx="29.500" cy="8" r="1.300" fill="#0b2a42" />
    <path d="M20 23q4 3 8 0" fill="none" stroke="#8a2b2b" strokeWidth="1.500" />
  </svg>
);

const Clam = ({ className }: { className: string }) => (
  <svg viewBox="0 0 48 40" className={`absolute overflow-visible ${className}`} strokeLinejoin="round">
    <path d="M5 28q19 18 38 0z" fill="#b98ad6" stroke="#7d5aa6" strokeWidth="1.500" />
    <circle className="reef-pearl" cx="24" cy="26" r="6" fill="#fff" />
    <g className="reef-lid">
      <path d="M5 28Q4 8 24 8t19 20q-19 6-38 0z" fill="#d3a9ee" stroke="#7d5aa6" strokeWidth="1.500" />
      <path d="M24 9v20M15 11l4 18M33 11l-4 18M9 17l8 11M39 17l-8 11" fill="none" stroke="#7d5aa6" strokeWidth="1" />
    </g>
  </svg>
);

const Turtle = () => (
  <svg viewBox="0 0 70 40" className="reef-swim block w-full overflow-visible" strokeLinejoin="round">
    {/* drawn swimming to the right */}
    {[0, 1, 2].map((i) => (
      <circle key={i} className="reef-trail" cx="6" cy={20 - i * 5} r={2.4 - i * 0.5} fill="none" stroke="#cfe8f5" style={{ animationDelay: `${i * 0.5}s` }} />
    ))}
    <path className="reef-flip-front" d="M40 23q6 15 17 15q-4-9-9-17z" fill="#4fa97a" />
    <path className="reef-flip-back" d="M22 24q-8 11-17 11q6-7 11-14z" fill="#4fa97a" />
    <g className="reef-head">
      <ellipse cx="60" cy="19" rx="9" ry="7" fill="#6cc492" />
      <circle className="reef-blink" cx="63" cy="17" r="1.600" fill="#0b2a42" />
    </g>
    <path d="M10 24Q14 4 33 4t22 20q-22 8-45 0z" fill="#2f7d5c" stroke="#1d5940" strokeWidth="1.500" />
    <path d="M24 8l-4 10l8 7M42 8l4 10l-8 8M28 25l-2-10l7-8l8 8l-3 11" fill="none" stroke="#9bd8a8" strokeWidth="1.200" />
  </svg>
);

/** A little seahorse, facing right: pink to violet, a golden coronet, a fluttering back fin and a curled tail. */
const Seahorse = () => (
  <svg viewBox="0 0 48 72" className="sea-float block size-full overflow-visible" strokeLinejoin="round" strokeLinecap="round" stroke="#8a3f8f" strokeWidth="1.400">
    <defs>
      <linearGradient id="seahorse-skin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff9ecb" />
        <stop offset="1" stopColor="#a678f0" />
      </linearGradient>
    </defs>
    {/* the fin on its back, rippling */}
    <path className="seahorse-fin" d="M14 30Q1 28 2 36q4 0 3 4q-4 2-2 6q6 2 13-4z" fill="#ffd36e" />
    {/* head with its snout, proud chest, and the tail rolled up under it */}
    <path d="M20 9c9-4 18 1 18 10q0 2 2 3l7 1q2 3-1 5l-9 0q-3 2-6 3q9 8 7 19q-2 9-9 12q-3 4 0 7q4 2 5-2q-1-3-3-1q-3-3 1-5q6-1 6 5q-2 9-11 8q-10-2-8-13q0-5 4-8q-12-6-11-18q1-8 8-11q-4-6 1-15z" fill="url(#seahorse-skin)" />
    {/* the ridged belly */}
    <path d="M31 33q8 9 5 19q-2 7-8 9q4-6 3-12q-2-9 0-16z" fill="#ffe6f3" stroke="none" />
    <path d="M31 39h5m-5 6h6m-6 6h5m-7 5h4" fill="none" strokeWidth="1" />
    {/* coronet */}
    <path d="M19 11l-3-9l7 5l3-7l3 7l6-4l-3 9q-6-3-13-1z" fill="#ffc83d" stroke="#b8791b" />
    <g className="reef-blink" style={{ transformOrigin: '30px 18px' }} stroke="none">
      <circle cx="30" cy="18" r="4.500" fill="#2a1240" />
      <circle cx="31.600" cy="16.400" r="1.800" fill="#fff" />
      <circle cx="28.800" cy="20" r=".8" fill="#fff" />
    </g>
    <ellipse cx="28" cy="26" rx="3.500" ry="2.200" fill="#ff6f91" stroke="none" opacity="0.8" />
    <path d="M18 38v.1M20 45v.1M17 31v.1" stroke="#ffe27a" strokeWidth="3" />
  </svg>
);

const Jelly = ({ className, delay }: { className: string; delay: string }) => (
  <svg viewBox="0 0 40 56" className={`sea-float absolute overflow-visible drop-shadow-[0_0_6px_#f0a8ff] ${className}`} style={{ animationDelay: delay }} strokeLinecap="round" strokeLinejoin="round">
    <g className="reef-arms" fill="none" stroke="#f3c4ff" strokeWidth="1.200" opacity="0.8">
      <path d="M8 24q-5 7 0 13t-2 14M15 25q4 8-1 15t2 14M25 25q-4 8 1 15t-2 14M32 24q5 7 0 13t2 14" />
    </g>
    <path className="reef-arms" style={{ animationDirection: 'reverse' }} d="M17 24q-4 8 1 13t-1 11M23 24q4 7-1 13t2 9" fill="none" stroke="#ffd9f2" strokeWidth="3" opacity="0.85" />
    <g className="reef-pulse">
      {/* a round dome with a frilled rim */}
      <path d="M3 23C3 9 10 3 20 3s17 6 17 20q-3 4-5.600 0q-3 4-5.700 0q-3 4-5.700 0q-3 4-5.700 0q-3 4-5.700 0q-2.600 4-5.600 0z" fill="#e79cff" fillOpacity="0.85" stroke="#fbe3ff" strokeWidth="1.200" />
      <path d="M9 15q2-7 9-8" fill="none" stroke="#fff" strokeWidth="2" opacity="0.7" />
      <circle cx="15" cy="17" r="1.700" fill="#3a1650" />
      <circle cx="25" cy="17" r="1.700" fill="#3a1650" />
      <path d="M17.500 20q2.500 2 5 0" fill="none" stroke="#3a1650" strokeWidth="1.200" />
    </g>
  </svg>
);

const Wreck = () => (
  <svg viewBox="0 0 120 80" className="absolute bottom-1 left-[54%] h-20 -rotate-6 overflow-visible opacity-90 md:h-24" strokeLinecap="round" strokeLinejoin="round">
    {/* two broken masts and what is left of a sail, then the hull with its holes */}
    <path d="M46 52L38 6M78 50l6-30M30 18l26-5" fill="none" stroke="#5a4636" strokeWidth="3.500" />
    <path d="M32 19l22-4q-4 10 0 20l-6-3l-3 6l-5-5l-4 3q2-9-4-17z" fill="#9fb3bd" opacity="0.7" />
    <path d="M6 46l18 6h62l26-16q-2 26-22 36H30Q12 66 6 46z" fill="#6b4f3a" stroke="#3f2e22" strokeWidth="2" />
    <path d="M13 56q40 8 92-6M22 65q34 5 70-2" fill="none" stroke="#3f2e22" strokeWidth="1.500" />
    <g fill="#1d2b36" stroke="#a98a66" strokeWidth="1.500">
      <circle cx="40" cy="60" r="4" />
      <circle cx="58" cy="61" r="4" />
      <circle cx="76" cy="59" r="4" />
    </g>
  </svg>
);

// where the small copies of a treasure land, in pixels from the chest
const spots = [[-34, 0], [-16, 2], [44, 1], [62, 3], [80, 0]] as const;

/** The chest: sea-teal planks bound in gold, a scallop for a lock, barnacles and a starfish clinging on. */
function ChestArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 64 52" className="absolute inset-0 size-full overflow-visible" strokeLinejoin="round" strokeLinecap="round">
      {open && <ellipse className="reef-gold" cx="32" cy="24" rx="32" ry="18" fill="#ffe27a" opacity="0.4" />}
      {open ? (
        // thrown back: we see its velvet lining, and the hoard heaped inside
        <g className="reef-lid-open">
          <path d="M8 26L5 9Q32-3 59 9l-3 17z" fill="#17636b" stroke="#0c3b42" strokeWidth="2" />
          <path d="M11 24L9 11Q32 2 55 11l-2 13z" fill="#a8275a" />
          <path d="M5 9Q32-3 59 9" fill="none" stroke="#ffc857" strokeWidth="3" />
          <path d="M10 27q6-9 13-5q5-8 12-3q8-5 11 3q6-2 8 5z" fill="#ffd34d" stroke="#c67f00" />
          <circle cx="24" cy="23" r="2.500" fill="#fff" />
          <circle cx="42" cy="23" r="2.200" fill="#7fe3ff" />
        </g>
      ) : (
        <g>
          <path d="M6 27Q6 7 32 7t26 20z" fill="#1f7f86" stroke="#0c3b42" strokeWidth="2" />
          <path d="M9 19q23-9 46 0" fill="none" stroke="#0c3b42" strokeWidth="1" />
          <path d="M16 11v16M48 11v16" stroke="#ffc857" strokeWidth="4" />
          <path d="M22 11q8-3 16-1" fill="none" stroke="#bff4ff" strokeWidth="1.500" opacity="0.7" />
        </g>
      )}
      <path d="M6 27h52v20q0 3-3 3H9q-3 0-3-3z" fill="#17636b" stroke="#0c3b42" strokeWidth="2" />
      <path d="M8 35h48M8 43h48" stroke="#0c3b42" strokeWidth="1" />
      <path d="M16 27v23M48 27v23" stroke="#ffc857" strokeWidth="4" />
      <path d="M5 27h54" stroke="#ffd966" strokeWidth="3.500" />
      {[16, 48].map((x) => [31, 39, 46].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill="#8a5a00" />))}
      {/* the scallop lock */}
      <path d="M32 44l-9-10q-1-5 4-5q1-4 5-3q4-1 5 3q5 0 4 5z" fill="#ffd966" stroke="#8a5a00" strokeWidth="1.200" />
      <path d="M32 43V28m-1 14l-6-9m8 9l6-9" fill="none" stroke="#8a5a00" strokeWidth="0.800" />
      <circle cx="32" cy="38" r="1.800" fill="#0c3b42" />
      <path d="M54 37l1.800 4l4.200 .5l-3.200 3l1 4.500l-3.800-2.400l-3.800 2.400l1-4.500l-3.200-3l4.200-.5z" fill="#ff7a59" stroke="#c9503c" />
      <g fill="#cfd8dc" stroke="#6f7f8c" strokeWidth="0.700">
        <circle cx="10" cy="47" r="2.600" />
        <circle cx="14" cy="49" r="1.600" />
        <circle cx="9" cy="30" r="1.500" />
      </g>
    </svg>
  );
}

/** A chest on the sand. Each tap brings the next treasure, the sixth only a grumble, then round again. It shuts by itself. */
function Chest() {
  const t = useT();
  const [taps, setTaps] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setBusy(false), 2000);
    return () => clearTimeout(timer);
  }, [busy]);
  const turn = (taps - 1) % (treasures.length + 1);
  const tired = busy && turn === treasures.length;
  const open = busy && !tired;
  return (
    <button
      type="button"
      data-slot="button"
      aria-label={t('Open the treasure chest', 'Mở rương kho báu')}
      aria-expanded={open}
      onClick={() => {
        // one thing at a time: a tap while the last one is still showing does nothing
        if (busy) return;
        setTaps(taps + 1);
        setBusy(true);
      }}
      className="focus-visible:ring-ring/50 pointer-events-auto absolute bottom-1 left-[35%] h-12 w-14 cursor-pointer touch-manipulation rounded-lg border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3 md:h-13 md:w-16"
    >
      <ChestArt open={open} />
      {open && (
        <span key={taps} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* light bursts out, the treasure rises large and turns, small ones spill on the sand */}
          <span className="reef-burst absolute bottom-1/2 left-1/2 size-24 rounded-full" style={{ background: `repeating-conic-gradient(${treasures[turn].light} 0 8deg, #0000 8deg 30deg)` }} />
          <span className="reef-rise absolute bottom-[60%] left-1/2 size-11 md:size-12">
            <Treasure kind={turn} className="reef-showoff size-full" />
          </span>
          {spots.map(([x, y], i) => (
            <span key={x} className="reef-spill absolute bottom-0 left-4 size-4" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${i * 0.08}s` } as React.CSSProperties}>
              <Treasure kind={turn} className="size-full" />
            </span>
          ))}
        </span>
      )}
      <span aria-live="polite" className="pointer-events-none absolute bottom-full left-1/2 z-10 -translate-x-1/2">
        {tired && <span className="gio-say bg-card text-card-foreground block rounded-2xl border px-3 py-1 text-sm font-bold whitespace-nowrap shadow-lg">{t('That’s enough babe!!!', 'Đủ rồi cưng ơi!!!')}</span>}
      </span>
    </button>
  );
}

/** A whale far off, only its shadow. */
const Whale = () => (
  <svg viewBox="0 0 220 80" className="block w-full fill-[#04141f] opacity-45">
    {/* drawn swimming to the right */}
    <path d="M52 40Q70 8 130 10t86 30q-14 26-70 28T52 46Q40 50 30 62q-10 2-12-4q8-6 10-16Q14 38 6 24q6-8 18 0q8 6 14 10q6 4 14 6z" />
    <path d="M128 60q-6 14-24 18q4-10 8-20z" />
    <circle cx="190" cy="36" r="2.500" fill="#7fd1d8" />
  </svg>
);

/** The school: it bolts when tapped, with a splash of bubbles. `ref` lets the day's water call it to food. */
function School({ colours, ref }: { colours?: string[]; ref?: React.Ref<HTMLDivElement> }) {
  const t = useT();
  const [taps, setTaps] = useState(0);
  const [scared, setScared] = useState(false);
  useEffect(() => {
    if (!scared) return;
    const timer = setTimeout(() => setScared(false), 1400);
    return () => clearTimeout(timer);
  }, [scared, taps]);

  return (
    // low enough that a fish bolting 30px up stays inside the strip
    <div ref={ref} className="reef-school absolute top-10">
      <button
        type="button"
        data-slot="button"
        aria-label={t('Startle the little fish', 'Làm đàn cá nhỏ giật mình')}
        onClick={() => {
          setTaps(taps + 1);
          setScared(true);
        }}
        className="focus-visible:ring-ring/50 pointer-events-auto relative block h-11 w-20 cursor-pointer touch-manipulation rounded-xl border-0 bg-transparent p-0 outline-none focus-visible:ring-3"
      >
        {school.map(([x, y, colour, away, up], i) => (
          <span key={`${x}-${y}`} className="absolute block transition-transform duration-500 ease-out" style={{ left: x, top: y, transform: scared ? `translate(${away}px, ${up}px)` : 'none' }}>
            {/* drawn facing left, so it is flipped to swim to the right */}
            <Fish className="top-0 left-0 w-5 -scale-x-100" colour={colours?.[i] ?? colour} />
          </span>
        ))}
        {taps > 0 && (
          <span key={taps} aria-hidden="true" className="pointer-events-none absolute inset-0">
            {[10, 45, 75].map((left, i) => (
              <span key={left} className="gio-bit absolute top-0 text-sm" style={{ left: `${left}%`, animationDelay: `${i * 0.12}s` }}>
                🫧
              </span>
            ))}
          </span>
        )}
      </button>
    </div>
  );
}

/** Under every signed-in page. By night a reef: coral, crab, clam, wreck, chest, turtle, whale, jellyfish. By day a lagoon that shares none of it. */
export function Reef() {
  const t = useT();
  const swim = useRef<HTMLDivElement>(null);
  const feeding = useRef(false);
  /** Food dropped at x: the day's school leaves its round, rushes there, eats, and goes back to where it was. */
  function feed(x: number) {
    const school = swim.current;
    const body = school?.firstElementChild;
    if (!school || !body || feeding.current) return false;
    if (isStill()) return true;
    feeding.current = true;
    school.style.animationPlayState = 'paused';
    const from = school.offsetLeft;
    const to = x - school.offsetWidth / 2;
    const way = to < from ? -1 : 1;
    const timing = { duration: 4000, easing: 'ease-in-out' };
    // the fish turn to face the way they are going, out and back
    body.animate([{ transform: `scaleX(${way})`, offset: 0 }, { transform: `scaleX(${way})`, offset: 0.68 }, { transform: `scaleX(${-way})`, offset: 0.72 }, { transform: `scaleX(${-way})`, offset: 0.97 }, { transform: 'scaleX(1)', offset: 1 }], timing);
    school.animate([{ left: `${from}px` }, { left: `${to}px`, offset: 0.3 }, { left: `${to}px`, offset: 0.7 }, { left: `${from}px` }], timing).onfinish = () => {
      school.style.animationPlayState = '';
      feeding.current = false;
    };
    return true;
  }

  return (
    <div className="sea-scene sea-shore pointer-events-none relative isolate overflow-hidden">
      <Lagoon onFeed={feed} />
      {/* by day the strip is taller, for the sky over the water */}
      <div className="sea-day h-14 md:h-16" />
      <div className="relative h-24 md:h-28">
      {/* the night reef: all of it in the dark only */}
      <div className="sea-night absolute inset-0">
        <div className="sea-night absolute inset-0">
          <div className="reef-wander absolute inset-0">
            <Tap label={t('Tickle the jellyfish', 'Cù con sứa')} move="gio-jump" bits="⚡" className="absolute top-7 left-[31%] h-10 w-7 md:h-11 md:w-8">
          <Jelly className="inset-0 size-full" delay="0s" />
        </Tap>
          </div>
          <div className="reef-wander absolute inset-0 [animation-delay:-7s] [animation-direction:reverse]">
            <Tap label={t('Tickle the little jellyfish', 'Cù con sứa nhỏ')} move="gio-spin" bits="✨" className="absolute top-8 left-[68%] h-7 w-5 md:h-8 md:w-6">
          <Jelly className="inset-0 size-full" delay="-2.5s" />
        </Tap>
          </div>
        </div>
        <div className="reef-whale absolute top-0 w-56 md:w-80">
          <Whale />
        </div>
        <div className="reef-turtle absolute top-2 w-16 md:w-20">
          <Tap label={t('Play with the turtle', 'Chơi với rùa biển')} move="gio-spin" bits="🫧" className="block h-10 w-full md:h-11">
            <Turtle />
          </Tap>
        </div>
        <Weed className="bottom-2 left-[1%] h-16 md:h-20" delay="0s" />
        <Weed className="bottom-1 left-[10%] h-10" delay="-2s" />
        <Weed className="right-[9%] bottom-1 h-14 md:h-16" delay="-1s" />
        <Wreck />
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute bottom-0 h-7 w-full fill-[var(--sand)]">
          <path d="M0 16q150-22 320-4t330 3t300-6t250 4V40H0z" />
        </svg>
        <div className="reef-glow absolute inset-0">
          <Tap label={t('Brush the orange coral', 'Chạm vào san hô cam')} move="gio-wiggle" bits="🫧" className="absolute bottom-2 left-[4%] h-14 w-11 md:h-16 md:w-13">
          <Branch className="inset-0 size-full" colour="#ff7a59" />
        </Tap>
          <Tap label={t('Brush the purple coral', 'Chạm vào san hô tím')} move="gio-jump" bits="✨" className="absolute bottom-2 left-[14%] h-9 w-10 md:h-12 md:w-14">
          <Fan className="inset-0 size-full" colour="#c86bd1" delay="-3s" />
        </Tap>
          <Tap label={t('Brush the yellow coral', 'Chạm vào san hô vàng')} move="gio-hop" bits="🌟" className="absolute right-[13%] bottom-2 h-8 w-9 md:h-11 md:w-12">
          <Fan className="inset-0 size-full" colour="#ffb627" delay="-1.5s" />
        </Tap>
          <Tap label={t('Brush the pink coral', 'Chạm vào san hô hồng')} move="gio-wiggle" bits="💗" className="absolute right-[3%] bottom-2 h-14 w-11">
          <Branch className="inset-0 size-full" colour="#ff5d8f" delay="-3s" />
        </Tap>
        </div>
        <Tap label={t('Listen to the shell', 'Nghe vỏ ốc')} move="gio-wiggle" bits="🎵" className="absolute bottom-1 left-[24%] size-6">
          <Shell className="inset-0 size-full" />
        </Tap>
        <Tap label={t('Knock on the clam', 'Gõ vào con trai')} move="gio-hop" bits="⚪" className="absolute bottom-1 left-[45%] h-9 w-11 md:h-10 md:w-12">
          <Clam className="inset-0 size-full" />
        </Tap>
        <Tap label={t('Cheer the starfish', 'Cổ vũ sao biển')} move="gio-jump" bits="⭐" className="absolute right-[28%] bottom-1 size-7">
          <span className="reef-star block size-full">
            <Starfish className="inset-0 size-full" />
          </span>
        </Tap>
        <div className="reef-crab absolute bottom-1 w-9 md:w-11">
          <Tap label={t('Poke the crab', 'Chọc con cua')} move="gio-jump" bits="💢" className="block h-6 w-full md:h-7">
            <Crab />
          </Tap>
        </div>
        <Chest />
        {bubbles.map(([left, size, start]) => (
          <span key={left} className="reef-bubble absolute bottom-6 rounded-full border border-[#cfe8f5]" style={{ left: `${left}%`, width: size, height: size, animationDelay: `${start}s` }} />
        ))}
        <School />
      </div>
      {/* by day: the lagoon's own sand, seahorse and fish */}
      <div className="sea-day absolute inset-0">
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-0 h-7 w-full fill-[#f3d9a4]">
          <path d="M0 16q150-22 320-4t330 3t300-6t250 4V40H0z" />
        </svg>
        <div aria-hidden="true" className="lagoon-ripples absolute inset-x-0 bottom-0 h-6" />
        <LagoonLife />
        <Tap label={t('Say hello to the seahorse', 'Chào cá ngựa')} move="gio-hop" bits="💗" className="absolute top-1 left-[31%] h-8.5 w-5.5 md:h-10 md:w-7">
          <Seahorse />
        </Tap>
        <School ref={swim} colours={['#ffd60a', '#ff4d6d', '#ffffff', '#ff8500', '#7b2cbf']} />
      </div>
      </div>
    </div>
  );
}
