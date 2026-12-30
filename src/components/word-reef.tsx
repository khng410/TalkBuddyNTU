'use client';
import type { T } from '@/lib/lang';
import { useT } from '@/components/lang';
import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { againWordAction, freshReefAction, knowWordAction } from '@/app/my-meetings/actions';
import { count } from '@/lib/count';
import { dayMonth } from '@/lib/time';
import { coralState, type Coral, type Reef, type RoundCard } from '@/lib/word-reef';
import { Gull } from './gull';
import { CardFace } from './practice';
import { Button } from './ui/button';

const SHOWN = 6;
// a slow save dims the buttons, a quick one does not flicker
const big = 'h-11 rounded-full px-5 font-bold aria-disabled:opacity-50 aria-disabled:delay-300';
const lost = (t: T) => t('We could not save this. Check your internet.', 'Chưa lưu được. Bạn kiểm tra mạng nhé.');

const ink = { stroke: 'var(--line)', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const PALE = '#fffdf6';

/** For each size, bud to full: the branches and where they end. */
const branches = [
  { d: 'M40 77V64', tips: [[40, 63]] },
  { d: 'M40 77V50M40 68Q29 65 28 55', tips: [[40, 49], [28, 54]] },
  { d: 'M40 77V36M40 68Q25 64 24 45M40 60Q56 57 56 42', tips: [[40, 35], [24, 44], [56, 41]] },
  { d: 'M40 77V20M40 68Q21 64 20 38M22 54Q10 51 9 36M40 60Q59 56 60 30M58 48Q71 46 72 32', tips: [[40, 19], [20, 37], [9, 35], [60, 29], [72, 31]] },
];
/** Tubes: middle, top and width. */
const tubes = [
  [[40, 63, 13]],
  [[33, 58, 13], [47, 49, 13]],
  [[25, 56, 12], [54, 48, 13], [39, 36, 14]],
  [[14, 52, 12], [66, 47, 12], [27, 34, 13], [53, 29, 13], [40, 17, 14]],
];
const fans = [0.32, 0.52, 0.76, 1];
const lobes = [[13, 42], [20, 27], [32, 18], [48, 18], [60, 27], [67, 42]];

/** Three kinds of coral in one outline. Words that came back turn the tips pale; the size stays. */
function CoralArt({ kind, size, pale, className }: { kind: number; size: number; pale: boolean; className: string }) {
  return (
    <svg viewBox="0 0 80 80" className={`overflow-visible ${className}`} aria-hidden="true" {...ink}>
      {kind === 0 && (
        <>
          <path d={branches[size].d} fill="none" strokeWidth="11" strokeLinecap="butt" />
          {branches[size].tips.map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill={pale ? PALE : '#ff7a59'} />)}
          <path d={branches[size].d} fill="none" stroke="#ff7a59" strokeWidth="7.800" strokeLinecap="butt" />
        </>
      )}
      {kind === 1 &&
        tubes[size].map(([x, y, w]) => (
          <g key={x}>
            <path d={`M${x - w / 2 + 2} 78L${x - w / 2} ${y}h${w}L${x + w / 2 - 2} 78z`} fill="#ffb627" />
            <ellipse cx={x} cy={y} rx={w / 2 + 1} ry="4.500" fill={pale ? PALE : '#ffd98a'} />
            <ellipse cx={x} cy={y} rx={w / 2 - 2.5} ry="2" fill="var(--line)" stroke="none" />
          </g>
        ))}
      {kind === 2 && (
        <g transform={`translate(40 78) scale(${fans[size]}) translate(-40 -78)`} style={{ strokeWidth: 1.6 / fans[size] }}>
          <path d="M37 78L36 66C10 64 2 42 13 28Q22 10 40 10T67 28C78 42 70 64 44 66L43 78z" fill="#ff8fa3" />
          <path d="M40 66V24M38 64Q22 56 18 40M42 64Q58 56 62 40M39 58Q30 44 32 24M41 58Q50 44 48 24" fill="none" />
          {lobes.map(([x, y]) => <circle key={x} cx={x} cy={y} r="5.500" fill={pale ? PALE : '#ffb3c0'} />)}
        </g>
      )}
    </svg>
  );
}

const Fish = ({ className }: { className: string }) => (
  <svg viewBox="0 0 32 20" className={className} aria-hidden="true" {...ink}>
    <path d="M21 10l9-7q-3 7 0 14z" fill="#e5484d" />
    <path d="M2 10Q12-1 24 10Q12 21 2 10z" fill={PALE} />
    <path d="M12 4.500q4 5.500 0 11q4.500 .500 8-2.500q1.500-3 0-6q-3.500-3-8-2.500z" fill="#e5484d" strokeWidth="1" />
    <circle cx="7" cy="9" r="1.200" fill="var(--line)" stroke="none" />
  </svg>
);

/** Always the same kind for the same class. */
const kindOf = (id: string) => parseInt(id.slice(0, 6), 16) % 3;

/** One stretch of sea floor: its edge starts and ends at one height, so neighbours join. */
const Ledge = () => (
  <svg viewBox="0 0 96 12" preserveAspectRatio="none" className="absolute -top-2.5 -left-px h-3 w-[calc(100%+2px)]" aria-hidden="true">
    <path d="M0 6Q24 0 48 6T96 6V12H0z" fill="var(--sand)" />
    <path d="M0 6Q24 0 48 6T96 6" fill="none" stroke="var(--line)" strokeWidth="1.600" vectorEffect="non-scaling-stroke" />
  </svg>
);

function Bed({ corals, here, grown, cheer }: { corals: Coral[]; here?: string; grown: string[]; cheer: boolean }) {
  const t = useT();
  const [phone, wide] = [3, 6].map((columns) => (columns - (corals.length % columns)) % columns);
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(var(--shallow),color-mix(in_oklab,var(--deep)_45%,var(--shallow)))]">
      <div aria-hidden="true" className="seigaiha absolute inset-0 opacity-70 dark:opacity-35" />
      <ul className="relative m-0 grid list-none grid-cols-3 p-0 md:grid-cols-6">
        {corals.map((c) => {
          const state = coralState(c, t);
          const lit = c.id === here;
          return (
            <li key={c.id} className="relative">
              <Link
                data-slot="reef"
                href={`/meetings/${c.id}#practise`}
                aria-label={`${c.topic}: ${state}. ${t('Open its practice cards', 'Mở thẻ luyện tập')}`}
                aria-current={lit || undefined}
                className="group/coral grid h-full grid-rows-[6rem_1fr] text-[#14213d] outline-none"
              >
                <span className="relative z-1 grid items-end justify-items-center">
                  <span key={`${c.size}${cheer && grown.includes(c.id)}`} className={`size-20 transition-transform group-hover/coral:-translate-y-0.5 ${grown.includes(c.id) ? 'word-grow' : ''}`}>
                    <CoralArt kind={kindOf(c.id)} size={c.size} pale={c.due > 0} className="size-full" />
                  </span>
                  {c.full && <span className="absolute top-2 right-3"><Fish className="word-fish w-7" /></span>}
                </span>
                <span className="relative grid content-start justify-items-center gap-0.5 bg-[var(--sand)] shadow-[1px_0_var(--sand)] px-1.5 pt-1 pb-3 text-center text-sm">
                  <Ledge />
                  <span className="relative line-clamp-2 leading-tight font-bold wrap-anywhere">{c.topic}</span>
                  <span className="relative tabular-nums">{state}</span>
                </span>
                {/* the class of the card being practised; the same frame shows where the keyboard is */}
                <span aria-hidden="true" className={`absolute inset-1 z-1 rounded-xl border-3 ${lit ? 'border-[#ffb627]' : 'border-transparent'} group-focus-visible/coral:border-[#fffdf6] group-focus-visible/coral:outline-2 group-focus-visible/coral:outline-[#14213d]`} />
              </Link>
            </li>
          );
        })}
        {/* bare sea floor up to the end of the row */}
        {Array.from({ length: Math.max(phone, wide) }, (_, i) => (
          <li key={i} aria-hidden="true" className={`grid-rows-[6rem_1fr] ${i < phone ? 'grid' : 'hidden'} ${i < wide ? 'md:grid' : 'md:hidden'}`}>
            <span />
            <span className="relative bg-[var(--sand)] shadow-[1px_0_var(--sand)]"><Ledge /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Card = RoundCard & { again?: boolean };

/** One coral for each class: it grows as its words are known. A round is a short mix of cards from all of them, under the corals. */
export function WordReef({ corals, round, next }: Reef) {
  const t = useT();
  // null: no round. The pile keeps its own cards, so a page drawn anew does not swap the one being read
  const [pile, setPile] = useState<Card[] | null>(null);
  const [from, setFrom] = useState<RoundCard[]>([]);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  // corals as they are after an answer, until the page itself comes with newer ones
  const [seen, setSeen] = useState(corals);
  const [newer, setNewer] = useState<Record<string, Coral>>({});
  const [grown, setGrown] = useState<string[]>([]);
  if (seen !== corals) {
    setSeen(corals);
    setNewer({});
  }
  const place = useRef<HTMLDivElement>(null);
  const [moves, setMoves] = useState(0);
  // the button that was pressed goes away: the reader moves on to what came instead, but not on arrival
  useEffect(() => {
    if (moves) place.current?.focus({ preventScroll: true });
  }, [moves]);

  function show(cards: Card[] | null) {
    setPile(cards);
    setShown(false);
    setError('');
    setMoves((n) => n + 1);
  }
  function start() {
    setFrom(round);
    setGrown([]);
    show(round);
  }
  function stop() {
    // the button comes back at once: a card offered twice is harmless
    setFrom([]);
    show(null);
    // not router.refresh(): without internet that leaves the site for the browser's own error page
    freshReefAction().catch(() => {});
  }
  function again(card: Card, rest: Card[]) {
    if (saving) return;
    // for a student who leaves now. When it does not arrive, only that is lost, so the round goes on
    if (!card.again) againWordAction(card.classId, card.key).catch(() => {});
    show([...rest, { ...card, again: true }]);
  }
  async function know(card: Card, rest: Card[]) {
    if (saving) return;
    setSaving(true);
    const result = await knowWordAction(card.classId, card.key, !card.again, !rest.length).catch(() => ({ error: lost(t), coral: undefined }));
    setSaving(false);
    if (result.error || !result.coral) return setError(result.error ?? lost(t));
    const now = result.coral;
    if (now.size > all.find((c) => c.id === now.id)!.size) setGrown((ids) => [...ids, now.id]);
    setNewer((others) => ({ ...others, [now.id]: now }));
    show(rest);
  }

  const all = corals.map((c) => newer[c.id] ?? c);
  const card = pile?.[0];
  const finished = pile?.length === 0;
  let front = all.slice(0, SHOWN);
  // a word from an older class: its coral takes the last place while the card is open
  const older = card && all.slice(SHOWN).find((c) => c.id === card.classId);
  if (older) front = [...front.slice(0, -1), older];
  const rest = all.slice(SHOWN);
  // after a round, wait for the page to bring what is next
  const upToDate = round !== from;
  const minutes = Math.max(1, Math.round(round.length / 5));

  return (
    <section aria-labelledby="word-reef" className="word-reef my-6">
      <h2 id="word-reef" className="m-0">{t('Your word reef', 'Rạn từ vựng của bạn')}</h2>
      <p className="text-muted-foreground m-0 mt-1 mb-3">{t('Words from your tutors’ notes. Say them aloud to keep them.', 'Từ trong ghi chú của trợ giảng. Hãy đọc to để nhớ lâu.')}</p>
      <Bed corals={front} here={card?.classId} grown={grown} cheer={finished} />

      <div ref={place} tabIndex={-1} className={`mt-3 outline-none ${card || finished ? 'bg-card rounded-2xl border p-4 shadow-sm sm:p-5' : ''}`}>
        {card && (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-muted-foreground m-0 min-w-0 text-sm wrap-anywhere tabular-nums">{pile!.length === 1 ? t('Last card', 'Thẻ cuối') : t(`${pile!.length} cards left`, `Còn ${pile!.length} thẻ`)}, {t('from', 'từ lớp')} “{card.topic}”</p>
              {/* up here, away from the thumb and from the button that scrolls to the top */}
              <Button variant="ghost" className="-mr-2 h-11 shrink-0 rounded-full px-3" aria-disabled={saving} onClick={() => !saving && stop()}>{t('Stop here', 'Dừng ở đây')}</Button>
            </div>
            <CardFace card={card} shown={shown} />
          </>
        )}
        {finished && (
          <div className="mb-3 flex items-center gap-4">
            <Gull pose="cheer" className="size-16 shrink-0" />
            <p className="m-0">
              <strong className="block text-lg">{t('Well done!', 'Giỏi lắm!')}</strong>
              {t(`You said ${count(from.length, 'card')} aloud.`, `Bạn đã đọc to ${from.length} thẻ.`)}
            </p>
          </div>
        )}
        {error && <p role="alert" className="error mt-0 mb-3">{error}</p>}
        {!card && upToDate && !round.length && (
          <p className="m-0">
            {!finished && t('Nothing to practise today. ', 'Hôm nay không có gì để luyện. ')}
            {next
              ? t(`${count(next.words, 'word')} ${next.words === 1 ? 'comes' : 'come'} back on ${dayMonth(next.day)}.`, `${next.words} từ sẽ quay lại vào ngày ${dayMonth(next.day, 'vi')}.`)
              : t('You know all of these words well. New ones come with your next class.', 'Bạn đã thuộc hết các từ này. Buổi học tới sẽ có từ mới.')}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {card ? (
            <>
              {card.back && !shown ? (
                <Button className={big} onClick={() => { setShown(true); setMoves((n) => n + 1); }}>{t('Show the answer', 'Xem đáp án')}</Button>
              ) : (
                <>
                  <Button className={big} aria-disabled={saving} onClick={() => know(card, pile!.slice(1))}>{error ? t('Try again', 'Thử lại') : t('I know it', 'Đã thuộc')}</Button>
                  <Button variant="outline" className={big} aria-disabled={saving} onClick={() => again(card, pile!.slice(1))}>{t('Again', 'Luyện lại')}</Button>
                </>
              )}
            </>
          ) : (
            upToDate && round.length > 0 && (
              <>
                <Button className={big} onClick={start}>{finished ? t(`Practise ${round.length} more`, `Luyện thêm ${round.length} thẻ`) : t(`Practise ${count(round.length, 'card')}`, `Luyện ${round.length} thẻ`)}</Button>
                <span className="text-muted-foreground">{t(`about ${count(minutes, 'minute')}`, `khoảng ${minutes} phút`)}</span>
              </>
            )
          )}
        </div>
      </div>

      {rest.length > 0 && !card && (
        <details className="group mt-2">
          <summary className="focus-visible:ring-ring/50 inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg font-bold outline-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden">
            {t('All corals', 'Tất cả san hô')} ({all.length})
            <ChevronDown aria-hidden="true" className="size-5 transition-transform duration-300 group-open:rotate-180" />
          </summary>
          <div className="mt-2"><Bed corals={rest} grown={grown} cheer={false} /></div>
        </details>
      )}
    </section>
  );
}
