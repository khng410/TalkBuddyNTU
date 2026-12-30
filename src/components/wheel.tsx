'use client';
import { useT } from '@/components/lang';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Celebration } from '@/components/celebration';
import { Dragon, FLIGHT_MS as SPIN_MS } from '@/components/dragon';
import { Storm } from '@/components/storm';
import { Crest, Umbrella } from '@/components/umbrella';
import { WheelSea } from '@/components/wheel-sea';
import { spinAction, type SpinOutcome } from '@/app/wheel/actions';
import { LuckyIcon, PearlIcon } from '@/components/icons';
import { fancy, glow, ItemArt } from '@/components/item-art';
import { isStill } from '@/components/still';
import { RarityTag } from '@/components/shop-tile';
import { RARITIES, type Rarity } from '@/lib/rarity';
import type { Role } from '@/lib/shop';
import { cn } from '@/lib/utils';

// The picture is for show: ten slices, each in a rarity's colour. The real chances are in the table under the wheel.
const SLICES: Rarity[] = ['normal', 'rare', 'normal', 'epic', 'normal', 'rare', 'normal', 'legendary', 'normal', 'mythic'];
const STEP = 360 / SLICES.length;

type Props = {
  role: Role;
  points: number;
  lucky: number;
  closed: boolean;
  on: boolean;
  cost: number;
  odds: Record<Rarity, number>;
  dup: Record<Rarity, number>;
  goal: { name: string; price: number } | null;
  /** The print lettering's class, for the celebration, which opens outside the page's own box. */
  font: string;
};

export function Wheel({ role, points, lucky, closed, on, cost, odds, dup, goal, font }: Props) {
  const t = useT();
  const router = useRouter();
  const turned = useRef(0);
  const wheelEl = useRef<SVGSVGElement>(null);
  const pointerEl = useRef<SVGSVGElement>(null);
  const scene = useRef<HTMLElement>(null);
  const discEl = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [outcome, setOutcome] = useState<SpinOutcome | null>(null);
  const [wins, setWins] = useState(0);
  const [party, setParty] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  /** Names the spin until its answer arrives, so that pressing again after a lost one is not paid twice. */
  const spinKey = useRef('');

  const why = !on ? t('The wheel is resting for now.', 'Vòng quay đang tạm nghỉ.') : closed ? t('This shop is closed to you for now.', 'Cửa hàng này tạm đóng với bạn.') : points < cost ? t(`You need ${cost - points} more points to spin.`, `Bạn cần thêm ${cost - points} điểm để quay.`) : '';
  const prize = outcome && 'prize' in outcome ? outcome.prize : null;

  // on a phone the prize, or what went wrong, lands below the screen's edge, so it is brought into view
  useEffect(() => {
    if (outcome) result.current?.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
  }, [outcome]);

  /** While it turns, the pointer flicks each time a slice goes by, as the pointer of a real wheel does. */
  function ticks() {
    let last = -1;
    let frame = 0;
    const look = () => {
      const el = wheelEl.current;
      if (el) {
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        const deg = (Math.atan2(m.b, m.a) * 180) / Math.PI;
        const slice = Math.floor((((-deg % 360) + 360) % 360) / STEP);
        if (last >= 0 && slice !== last) {
          pointerEl.current?.animate([{ rotate: '0deg' }, { rotate: '-26deg' }, { rotate: '0deg' }], { duration: 120 });
        }
        last = slice;
      }
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }

  async function spin() {
    // the sky is where the dragon goes, so the whole scene comes into view first
    scene.current?.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
    setSpinning(true);
    setOutcome(null);
    let answer: SpinOutcome;
    try {
      spinKey.current ||= crypto.randomUUID();
      answer = await spinAction(role, spinKey.current);
      spinKey.current = '';
    } catch {
      // a network or database failure: the spin may have been made. The same key asks for its prize, or makes it now
      answer = { error: t('No answer from the server. Check your connection and press Spin again. If this spin already counted, you get its prize and do not pay twice.', 'Máy chủ không trả lời. Bạn kiểm tra kết nối rồi bấm Quay lần nữa. Nếu lượt này đã được tính, bạn vẫn nhận quà và không bị trừ điểm hai lần.') };
    }
    if ('error' in answer) {
      setOutcome(answer);
      setSpinning(false);
      return;
    }
    // turn to a slice of the rarity that was won, a few full turns first
    const options = SLICES.flatMap((r, i) => (r === answer.prize.rarity ? [i] : []));
    const target = options[Math.floor(Math.random() * options.length)];
    const jitter = (Math.random() - 0.5) * (STEP * 0.6);
    turned.current += 360 * 8 + ((360 - ((target * STEP + STEP / 2 + jitter) % 360)) - (turned.current % 360));
    const still = isStill();
    setAngle(turned.current);
    const stop = still ? () => {} : ticks();
    await new Promise((done) => setTimeout(done, still ? 0 : SPIN_MS + 150));
    stop();
    setOutcome(answer);
    setWins((n) => n + 1);
    setParty(fancy(answer.prize.rarity) && !answer.prize.duplicate);
    setSpinning(false);
    router.refresh(); // new balances, now that the wheel has stopped
  }

  return (
    <>
      {party && prize && <Celebration prize={prize} font={font} onClose={() => setParty(false)} back={button} />}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 sm:px-6">
        <p className="m-0 flex items-center gap-2">
          <PearlIcon className="size-8 shrink-0" />
          <span><strong className="text-2xl font-extrabold tabular-nums">{points}</strong> {t(points === 1 ? 'point' : 'points', 'điểm')}</span>
        </p>
        <p className="m-0 flex items-center gap-2">
          <LuckyIcon className="size-7 shrink-0" />
          <span><strong className="text-2xl font-extrabold tabular-nums">{lucky}</strong> {t('lucky', 'may mắn')}</span>
        </p>
        {goal && (
          <div className="w-full text-sm sm:ml-auto sm:w-56">
            <div role="progressbar" aria-label={t(`Lucky points toward ${goal.name}`, `Điểm may mắn để đổi ${goal.name}`)} aria-valuemin={0} aria-valuemax={goal.price} aria-valuenow={Math.min(lucky, goal.price)} className="bg-secondary h-2.5 overflow-hidden rounded-full border border-[var(--ink)]">
              <div className="h-full bg-[var(--sea-gold)] transition-[width] duration-700" style={{ width: `${Math.min(100, (lucky / goal.price) * 100)}%` }} />
            </div>
            <p className="m-0 mt-1 truncate font-bold">{lucky >= goal.price ? t(`You can buy ${goal.name}!`, `Bạn đổi được ${goal.name} rồi!`) : t(`${goal.price - lucky} more for ${goal.name}`, `Còn ${goal.price - lucky} để đổi ${goal.name}`)}</p>
          </div>
        )}
      </div>

      <section ref={scene} aria-label={t('The wheel', 'Vòng quay')} className="relative isolate scroll-mt-16 scroll-mb-20 sm:scroll-mb-4 h-[calc(var(--room)+var(--w)+10.5rem)] touch-manipulation overflow-hidden [--room:9rem] [--w:min(70vw,21rem)]">
        <WheelSea rough={spinning} rarity={prize?.rarity ?? null} win={wins} />
        <Dragon flying={spinning} wheel={discEl} />
        <Storm on={spinning} />
        <div ref={discEl} className="pointer-events-none absolute top-[var(--room)] left-1/2 z-[3] w-[var(--w)] -translate-x-1/2">
          <div className="ws-rock relative">
            <Umbrella ref={wheelEl} slices={SLICES} style={{ transform: `rotate(${angle}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.2, 0.6, 0.2, 1)` : 'none' }} />
            <svg ref={pointerEl} aria-hidden="true" viewBox="0 0 28 34" className="absolute -top-3 left-1/2 z-10 w-7 origin-top -translate-x-1/2 overflow-visible">
              <path d="M14 33L2.500 9a13 13 0 0 1 23 0z" fill="#c0412a" stroke="#f4ead3" strokeWidth="5" strokeLinejoin="round" />
              <path d="M14 33L2.500 9a13 13 0 0 1 23 0z" fill="#c0412a" stroke="#1d1a17" strokeWidth="1.800" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <button ref={button} type="button" onClick={spin} disabled={!!why || spinning} className="ink-big absolute bottom-4 left-1/2 z-[6] -translate-x-1/2">
          {spinning ? <span className="text-lg">{t('Spinning…', 'Đang quay…')}</span> : t('Spin', 'Quay')}
          {!spinning && <small>{cost} {t('points', 'điểm')}</small>}
        </button>
      </section>

      <div ref={result} className="scroll-mb-24 px-4 pt-3 sm:px-6">
        {why && !spinning && <p className="m-0 text-center font-bold">{why}</p>}
        <div aria-live="polite">
          {outcome && 'error' in outcome && <p className="error m-0 py-2 text-center">{outcome.error}</p>}
          {prize && (
            <div className={cn('prize-rise bg-card text-card-foreground mx-auto my-2 flex w-full max-w-lg flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-xl border-2 border-[var(--ink)] px-4 py-3', glow[prize.rarity])}>
              <ItemArt item={prize} />
              <div className="min-w-0 flex-1 basis-40">
                <h2 className="m-0 mb-1 text-xl leading-snug wrap-anywhere">{prize.duplicate ? t(`You already have ${prize.name}`, `Bạn đã có ${prize.name}`) : t(`You won ${prize.name}!`, `Bạn trúng ${prize.name}!`)}</h2>
                <RarityTag rarity={prize.rarity} className={fancy(prize.rarity) ? 'tag-sheen' : undefined} />
                <p className="text-muted-foreground m-0 mt-1 flex items-center gap-1.5 text-sm font-bold">
                  <LuckyIcon className="size-5" />+{prize.luckyGained} {t(prize.luckyGained === 1 ? 'lucky point' : 'lucky points', 'điểm may mắn')}
                  {prize.duplicate ? t(' for the duplicate', ' vì trùng vật phẩm') : ''}
                </p>
              </div>
              <div aria-hidden="true" className="hidden sm:block"><span className="ink-stamp">{prize.duplicate ? t('Again', 'Trùng') : t('Won', 'Trúng')}</span></div>
            </div>
          )}
        </div>
      </div>

      <section aria-labelledby="wheel-odds" className="px-4 sm:px-6">
        <h2 id="wheel-odds" className="mt-5 mb-1">{t('The chances', 'Tỉ lệ trúng')}</h2>
        <p className="mt-0 mb-3">{t('The picture of the wheel is for show. These are the real chances for every spin.', 'Hình vòng quay chỉ để minh họa. Đây là tỉ lệ thật của mỗi lượt quay.')}</p>
        <table className="w-full border-collapse bg-transparent text-base">
          <thead>
            <tr className="text-sm">
              <th className="bg-transparent px-0">{t('Rarity', 'Độ hiếm')}</th>
              <th className="bg-transparent px-2">{t('Chance', 'Tỉ lệ')}</th>
              <th className="bg-transparent px-0 text-right">{t('Extra lucky points if you already have it', 'Điểm may mắn thêm nếu bạn đã có')}</th>
            </tr>
          </thead>
          <tbody>
            {RARITIES.map((r) => (
              <tr key={r}>
                <td className="px-0"><span className="flex items-center gap-2"><Crest rarity={r} className="size-7 shrink-0" /><RarityTag rarity={r} /></span></td>
                <td className="px-2 font-bold tabular-nums">{odds[r]}%</td>
                <td className="px-0 text-right tabular-nums">+{1 + dup[r]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
