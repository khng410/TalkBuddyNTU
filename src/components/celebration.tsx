'use client';
import { useT } from '@/components/lang';
import { Dialog } from 'radix-ui';
import { useEffect, useRef } from 'react';
import type { SpinOutcome } from '@/app/wheel/actions';
import { Jellyfish, Manta, Otter, Pufferfish, Seahorse, Shark, Shrimp } from '@/components/hero-animals';
import { LuckyIcon } from '@/components/icons';
import { glow, ItemArt } from '@/components/item-art';
import { Koi } from '@/components/sea-banner';
import { ShareWin } from '@/components/share-win';
import { RarityTag } from '@/components/shop-tile';
import { Swimmer, Whale } from '@/components/wheel-sea';
import { cn } from '@/lib/utils';
import { useStill } from './still';

type Prize = Extract<SpinOutcome, { prize: unknown }>['prize'];

// what the fireworks are made of, and how long between two of them: the rarer the prize, the more there are
const SHOW: Partial<Record<Prize['rarity'], { inks: string[]; every: number }>> = {
  epic: { inks: ['#c9b3f0', '#f4ead3', '#7fd1d8'], every: 750 },
  legendary: { inks: ['#f0c25a', '#f4ead3', '#e8674c'], every: 500 },
  mythic: { inks: ['#f08bb8', '#f0c25a', '#7fd1d8', '#f4ead3', '#c9b3f0'], every: 340 },
};

type Shell = { x: number; top: number; born: number; ink: string; core: string; size: number; rays: number };
const RISE = 650;
const BLOOM = 1700;

/** Fireworks as the old prints drew them: a thin tail going up, then a round flower of rays. No flash lights the page. */
function Fireworks({ rarity }: { rarity: Prize['rarity'] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useStill();
  useEffect(() => {
    const c = canvas.current!;
    const g = c.getContext('2d')!;
    const { inks, every } = SHOW[rarity] ?? SHOW.epic!;
    let frame = 0, width = 0, height = 0, next = 0, sent = 0, shells: Shell[] = [];
    const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
    const shell = (x: number, top: number, born: number): Shell => ({ x, top, born, ink: any(inks), core: any(inks), size: Math.min(width, height) * (0.16 + Math.random() * 0.12), rays: 22 + Math.floor(Math.random() * 12) });

    const paint = (s: Shell, age: number) => {
      const [x, top] = [s.x * width, s.top * height];
      if (age < RISE) {
        const y = height * 0.8 + (top - height * 0.8) * (1 - (1 - age / RISE) ** 2);
        g.strokeStyle = s.core;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 26);
        g.stroke();
        return;
      }
      const k = Math.min(1, (age - RISE) / BLOOM);
      const open = 1 - (1 - k) ** 4;
      g.globalAlpha = 1 - k ** 3;
      for (const [reach, ink, turn, dot] of [[1, s.ink, 0, 2.6], [0.58, s.core, 0.5, 2]] as const) {
        g.strokeStyle = g.fillStyle = ink;
        g.lineWidth = 1.6;
        for (let i = 0; i < s.rays; i++) {
          const a = ((i + turn) / s.rays) * Math.PI * 2;
          const fall = k * k * s.size * 0.35;
          const [from, to] = [s.size * reach * open * (0.45 + k * 0.4), s.size * reach * open];
          g.beginPath();
          g.moveTo(x + Math.cos(a) * from, top + Math.sin(a) * from + fall * 0.6);
          g.lineTo(x + Math.cos(a) * to, top + Math.sin(a) * to + fall);
          g.stroke();
          g.beginPath();
          g.arc(x + Math.cos(a) * to, top + Math.sin(a) * to + fall, dot, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalAlpha = 1;
    };
    const size = () => {
      const scale = Math.min(devicePixelRatio || 1, 2);
      [width, height] = [c.clientWidth, c.clientHeight];
      c.width = width * scale;
      c.height = height * scale;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.lineCap = 'round';
      // without motion the flowers simply stand open in the sky
      if (still) [[0.18, 0.16], [0.8, 0.12], [0.5, 0.08]].forEach(([x, y]) => paint(shell(x, y, 0), RISE + BLOOM * 0.45));
    };
    const sized = new ResizeObserver(size);
    sized.observe(c);
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now > next) {
        // left, right and middle in turn, where the card does not cover them: beside it, or on a phone above and below it.
        // The first three go up together
        for (let more = sent ? 1 : 3; more > 0; more--) {
          const third = sent++ % 3;
          const x = [0.05 + Math.random() * 0.24, 0.71 + Math.random() * 0.24, 0.35 + Math.random() * 0.3][third];
          const beside = width >= 640 && third < 2;
          shells.push(shell(x, beside ? 0.12 + Math.random() * 0.36 : Math.random() < 0.5 ? 0.05 + Math.random() * 0.07 : 0.57 + Math.random() * 0.05, now));
        }
        next = now + every * (0.7 + Math.random() * 0.6);
      }
      g.clearRect(0, 0, width, height);
      shells = shells.filter((s) => now - s.born < RISE + BLOOM);
      shells.forEach((s) => paint(s, now - s.born));
    };
    if (!still) frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
    };
  }, [rarity, still]);
  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />;
}

/** One guest at the party, jumping for joy in its own time. */
const Guest = ({ at, beat, children }: { at: string; beat: number; children: React.ReactNode }) => (
  <span className={`ws-cheer absolute block ${at}`} style={{ animationDelay: `${-beat * 0.37}s`, animationDuration: `${1.1 + (beat % 4) * 0.16}s` }}>{children}</span>
);

/** One row of water: a pale crest, then scales on flat blue. */
const Water = ({ className, colour }: { className: string; colour: string }) => (
  <div className={`absolute inset-x-0 bottom-0 ${className}`}>
    <div className="wave-cut absolute inset-x-0 bottom-full mb-0.5 h-9 bg-[#f4ead3]" />
    <div className="wave-cut absolute inset-x-0 bottom-full -mb-px h-9" style={{ background: colour }} />
    <div className="absolute inset-0" style={{ background: colour }}><div className="seigaiha absolute inset-0" /></div>
  </div>
);

/** Every animal of the wheel's sea, in and out of two rows of waves. */
function Party() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative h-[clamp(11rem,36svh,21rem)] w-full shrink-0">
      <Guest at="bottom-[36%] left-[1%] w-[42%] max-w-80 lg:left-[12%]" beat={1}><Whale className="w-full" /></Guest>
      <Guest at="right-[1%] bottom-[38%] h-20 w-[40%] max-w-80 lg:right-[12%]" beat={3}><Shark name="party" className="bottom-0 w-full" /></Guest>
      <Guest at="bottom-[52%] left-[40%] h-12 w-[21%] max-w-44 lg:left-[43%]" beat={6}><Manta name="party" className="bottom-0 w-full" /></Guest>
      <Water className="h-[44%]" colour="#2f6690" />
      <Guest at="bottom-[30%] left-[4%] h-10 w-20 sm:left-[8%] sm:w-36" beat={2}><Otter name="party" className="bottom-0 w-full" /></Guest>
      <Guest at="bottom-[22%] left-[30%] h-16 w-9 sm:w-14" beat={5}><Jellyfish name="party" className="bottom-0 w-full" /></Guest>
      <Guest at="bottom-[27%] left-[45%] h-10 w-12 sm:w-24" beat={4}><Pufferfish name="party" className="bottom-0 w-full" /></Guest>
      <Guest at="right-[29%] bottom-[20%] h-16 w-8 sm:w-12" beat={7}><Seahorse name="party" className="bottom-0 w-full" /></Guest>
      <Guest at="right-[4%] bottom-[24%] h-14 w-20 sm:right-[8%] sm:w-36" beat={8}><Swimmer className="bottom-0 w-full" /></Guest>
      <Water className="h-[18%]" colour="#173a63" />
      {(['#d9442f', '#f2a63b', '#f7f1e1'] as const).map((fill, i) => (
        <Guest key={fill} at={['bottom-[7%] left-[14%] w-12 sm:w-20', 'bottom-[4%] left-[52%] w-11 sm:w-16', 'right-[16%] bottom-[7%] w-12 sm:w-20'][i]} beat={9 + i * 2}>
          <svg viewBox="-26 -13 46 26" className="w-full overflow-visible"><Koi at={i === 2 ? 'scale(-1 1)' : 'rotate(-14)'} fill={fill} patch={i === 2 ? '#d9442f' : '#f7f1e1'} /></svg>
        </Guest>
      ))}
      <Guest at="bottom-[2%] left-[32%] h-10 w-14 sm:w-24" beat={12}><Shrimp name="party" className="bottom-0 w-full" /></Guest>
    </div>
  );
}

/**
 * The celebration for a new epic, legendary or mythic item: fireworks, the prize, and the whole sea jumping for the winner.
 * It opens over the page and is closed by its button or Escape. `font` is the print lettering, which a portal does not inherit.
 */
export function Celebration({ prize, font, onClose, back }: { prize: Prize; font: string; onClose: () => void; back: React.RefObject<HTMLElement | null> }) {
  const t = useT();
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-in fade-in fixed inset-0 z-50 bg-[#0b1a2e] duration-500" />
        <Dialog.Content
          className={`${font} ink ink-theme fixed inset-0 z-50 flex flex-col overflow-x-hidden overflow-y-auto outline-none`}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            back.current?.focus({ preventScroll: true });
          }}
        >
          <Fireworks rarity={prize.rarity} />
          <div className="relative z-10 grid flex-1 place-items-center px-4 pt-6 pb-3">
            <div className={cn('prize-rise bg-card text-card-foreground grid w-full max-w-sm justify-items-center gap-2 rounded-2xl px-5 py-5 text-center', glow[prize.rarity])}>
              <ItemArt item={prize} />
              <Dialog.Title className="m-0 text-2xl leading-snug font-extrabold wrap-anywhere">{t(`You won ${prize.name}!`, `Bạn trúng ${prize.name}!`)}</Dialog.Title>
              <RarityTag rarity={prize.rarity} className="tag-sheen" />
              <Dialog.Description className="text-muted-foreground m-0 flex items-center gap-1.5 font-bold">
                <LuckyIcon className="size-5" />+{prize.luckyGained} {t(prize.luckyGained === 1 ? 'lucky point' : 'lucky points', 'điểm may mắn')}
              </Dialog.Description>
              <div className="mt-1 flex flex-wrap justify-center gap-2">
                <ShareWin itemId={prize.id} name={prize.name} win="wheel" look={`${font} ink ink-theme`} />
                <Dialog.Close data-slot="button" className="ink-btn">{t('Continue', 'Tiếp tục')}</Dialog.Close>
              </div>
            </div>
          </div>
          <Party />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
