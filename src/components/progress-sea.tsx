'use client';
import Link from 'next/link';
import { useState } from 'react';
import { count } from '@/lib/count';
import type { Measure, Progress } from '@/lib/progress';
import { dayMonth, duration } from '@/lib/time';
import { cn } from '@/lib/utils';
import { Fold } from './fold';
import { useT } from './lang';
import { Button } from './ui/button';
import { Boat } from './voyage';

const MEASURES: Measure[] = ['classes', 'turns', 'speaking', 'words'];
const HEIGHT = 256;
/** Sea level for nothing at all, and the highest wave, from the top. */
const [LOW, HIGH] = [196, 104];
const ink = { stroke: 'var(--line)', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const slide = 'duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]';

const Buoy = () => (
  <svg viewBox="0 0 16 20" className="w-3.5" {...ink}>
    <path d="M8 6V1.500" />
    <path d="M3 17L5.500 6h5L13 17z" fill="#e5484d" />
    <path d="M4.200 12h7.600l.7 3H3.500z" fill="#fffdf6" strokeWidth="1" />
  </svg>
);

const Cloud = ({ className }: { className: string }) => (
  <svg viewBox="0 0 64 26" className={className} {...ink}>
    <path d="M8 24q-7-1-6-8q2-6 9-5q2-9 12-9q9 0 12 7q9-4 13 4q11-2 13 6q0 5-6 5z" fill="var(--plate)" />
    <path d="M14 18q0-6 6-6t5 5q-1 3-4 2M38 18q0-5 5-5t4 4" fill="none" />
  </svg>
);

/** The student's own numbers: choose one, and the sea shows it for the last 8 weeks. The higher the wave, the more that week. */
export function ProgressSea({ total, weeks, unmeasured, teaches }: Progress & { teaches: boolean }) {
  const t = useT();
  const [measure, setMeasure] = useState<Measure>('classes');
  // the week under the mouse wins over the week chosen by a tap or the arrow keys
  const [picked, setPicked] = useState<number | null>(null);
  const [under, setUnder] = useState<number | null>(null);
  const lit = under ?? picked;
  const name: Record<Measure, string> = {
    classes: t('Classes', 'Buổi học'),
    turns: t('Turns to speak', 'Lượt nói'),
    speaking: t('Speaking time', 'Thời lượng nói'),
    words: t('Words learned', 'Từ đã học'),
  };
  const show = (m: Measure, value: number | null) => (value === null ? t('not measured', 'chưa đo') : m === 'speaking' ? duration(value, t) : String(value));
  /** Only "more" is counted out: the week is not over yet, so "less" would be true on every Monday. */
  const beside = (m: Measure) => {
    const [before, now] = weeks.slice(-2).map((w) => w[m]);
    if (now !== null && before !== null && now > before) return t(`${show(m, now - before)} more than last week`, `hơn tuần trước ${show(m, now - before)}`);
    return t(`Last week: ${show(m, before)}`, `Tuần trước: ${show(m, before)}`);
  };

  const values = weeks.map((w) => w[measure]);
  const most = Math.max(...values.map((v) => v ?? 0));
  const best = weeks.findLast((w) => (w[measure] ?? 0) === most)!;
  const tops = values.map((v) => LOW - (most ? (v ?? 0) / most : 0) * (LOW - HIGH));
  const x = (i: number) => (i + 0.5) * 100;
  // flat at every week, so the curve never rises above or sinks below a real number
  const waves = tops.slice(1).map((y, i) => `C${x(i) + 50} ${tops[i]} ${x(i) + 50} ${y} ${x(i + 1)} ${y}`).join('');
  const surface = `M-10 ${tops[0]}L50 ${tops[0]}${waves}L${weeks.length * 100 + 10} ${tops.at(-1)}`;
  // `d` as a style lets the wave move from one number to the next; browsers without it use the attribute and jump
  const line = (d: string) => ({ d, style: { d: `path("${d}")` } as React.CSSProperties });
  // the label has no unit, the line under the title has
  const short = (v: number | null) => (v === null ? '–' : measure === 'speaking' && v ? (v < 30 ? '<1' : String(Math.round(v / 60))) : String(v));
  const inWeek = best === weeks.at(-1) ? t('this week', 'tuần này') : t(`the week of ${dayMonth(best.week)}`, `tuần từ ${dayMonth(best.week, 'vi')}`);

  const weekName = (i: number) => (i === weeks.length - 1 ? t('This week', 'Tuần này') : t(`Week of ${dayMonth(weeks[i].week)}`, `Tuần từ ${dayMonth(weeks[i].week, 'vi')}`));
  const weekLine = (i: number) => {
    const w = weeks[i];
    const spoke = w.speaking === null ? t('speaking not measured', 'chưa đo thời lượng nói') : t(`${duration(w.speaking, t)} speaking`, `nói ${duration(w.speaking, t)}`);
    return `${weekName(i)}: ${[t(count(w.classes, 'class', 'classes'), `${w.classes} buổi học`), t(count(w.turns, 'turn', 'turns'), `${w.turns} lượt nói`), spoke, t(count(w.words, 'word', 'words'), `${w.words} từ`)].join(', ')}.`;
  };

  return (
    <>
      <section aria-label={t('Week by week', 'Theo từng tuần')} className="sea-chart bg-card text-card-foreground my-6 overflow-hidden rounded-2xl border shadow-md">
        <h2 className="m-0 px-4 pt-4 sm:px-5">{t('This week so far', 'Tuần này đến giờ')}</h2>
        <div role="group" aria-label={t('What the sea shows', 'Số liệu hiển thị trên biển')} className="grid grid-cols-2 gap-1 p-2 sm:p-3 lg:grid-cols-4">
          {MEASURES.map((m) => (
            <button
              key={m}
              type="button"
              data-slot="measure"
              aria-pressed={m === measure}
              onClick={() => { setMeasure(m); setPicked(null); }}
              className={cn(
                'focus-visible:ring-ring/50 grid cursor-pointer touch-manipulation content-start gap-0.5 rounded-xl px-2.5 py-2.5 text-left outline-none transition-colors focus-visible:ring-3 sm:px-3',
                m === measure ? 'bg-secondary text-secondary-foreground' : 'hover:bg-muted',
              )}
            >
              <span className={cn('text-sm font-semibold', m === measure && 'text-primary')}>{name[m]}</span>
              <span className="text-xl font-extrabold tabular-nums">{show(m, weeks.at(-1)![m])}</span>
              <span className="text-sm">{beside(m)}</span>
              {total[m] !== null && <span className="text-muted-foreground text-sm">{t(`${show(m, total[m])} in all`, `Tổng cộng: ${show(m, total[m])}`)}</span>}
            </button>
          ))}
        </div>

        <div className="border-t px-4 pt-4 pb-3 sm:px-5">
          <h3 className="m-0">{t(`${name[measure]}, last 8 weeks`, `${name[measure]}, 8 tuần gần đây`)}</h3>
          {/* room for two lines on a phone, so the sea does not jump under the finger */}
          <p role="status" className="text-muted-foreground m-0 min-h-10 text-sm sm:min-h-5">
            {lit !== null ? (
              <span className="text-foreground">{weekLine(lit)}</span>
            ) : (
              <>
                {most
                  ? t(`Highest wave: ${show(measure, most)}, ${inWeek}.`, `Sóng cao nhất: ${show(measure, most)}, ${inWeek}.`)
                  : t('A calm sea so far. It rises with your next class.', 'Biển đang lặng. Sóng sẽ lên sau buổi học tới của bạn.')}
                {measure === 'speaking' && most > 0 && t(' The numbers are minutes.', ' Các số tính bằng phút.')}
              </>
            )}
          </p>
        </div>
        <div className="relative">
          <div aria-hidden="true" className="relative overflow-hidden border-y-[1.6px] border-[var(--line)] bg-[linear-gradient(var(--shallow),var(--deep))]" style={{ height: HEIGHT }}>
            <div className="seigaiha absolute inset-0 opacity-70 dark:opacity-35" />
            {/* the sky is what is drawn: under it the fish-scale waves keep their shape at any width */}
            <svg viewBox={`0 0 ${weeks.length * 100} ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
              <path {...line(surface)} transform="translate(0 5)" className={cn('transition-[d]', slide)} fill="none" stroke="#fffdf6" strokeOpacity="0.85" strokeWidth="5" vectorEffect="non-scaling-stroke" />
              <path {...line(`${surface}L${weeks.length * 100 + 10} -10L-10 -10Z`)} className={cn('transition-[d]', slide)} fill="var(--sky)" />
              <path {...line(surface)} className={cn('transition-[d]', slide)} fill="none" stroke="var(--line)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <svg viewBox="0 0 44 44" className="absolute top-3 left-[6%] w-11" {...ink}>
              <circle cx="22" cy="22" r="19" className="fill-[#e5484d] dark:fill-[#f3ead2]" />
            </svg>
            <Cloud className="absolute top-5 left-[27%] w-14 sm:w-16" />
            <Cloud className="absolute top-2 left-[58%] w-10 sm:w-12" />
            {lit !== null && <div className="absolute inset-y-0 bg-white/30 dark:bg-white/10" style={{ left: `${(lit * 100) / weeks.length}%`, width: `${100 / weeks.length}%` }} />}
            {weeks.map((w, i) => {
              const current = i === weeks.length - 1;
              return (
                <div key={w.week} className={cn('absolute grid -translate-x-1/2 -translate-y-full justify-items-center transition-[top]', slide)} style={{ left: `${x(i) / weeks.length}%`, top: tops[i] + (current ? 5 : 3) }}>
                  <span className={cn('grid justify-items-center transition-transform duration-200 ease-out', lit === i && '-translate-y-1.5')}>
                    <span className={cn('text-foreground tabular-nums', current ? 'text-lg/6 font-extrabold' : 'text-sm font-bold')}>{short(values[i])}</span>
                    {current ? <Boat className="sea-rock w-9" /> : <Buoy />}
                  </span>
                </div>
              );
            })}
          </div>
          <div aria-hidden="true" className="grid py-2.5 text-center text-xs sm:text-sm" style={{ gridTemplateColumns: `repeat(${weeks.length}, 1fr)` }}>
            {weeks.map((w, i) => (i === weeks.length - 1 ? <b key={w.week}>{t('Now', 'Nay')}</b> : <span key={w.week} className={cn('tabular-nums', lit === i ? 'text-foreground' : 'text-muted-foreground')}>{Number(w.week.slice(8))}/{Number(w.week.slice(5, 7))}</span>))}
          </div>
          {/* one strip to touch for each week, over the sea and its date */}
          <div role="radiogroup" aria-label={t('Look at one week', 'Xem từng tuần')} onPointerLeave={() => setUnder(null)} className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
            {weeks.map((w, i) => (
              <label
                key={w.week}
                // the 44px rule for fingers would push the strips off their weeks on a narrow phone
                style={{ minWidth: 0 }}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setUnder(i)}
                className="has-focus-visible:ring-ring relative m-0 block cursor-pointer touch-manipulation rounded-lg has-focus-visible:ring-3 has-focus-visible:ring-inset"
              >
                <input type="radio" name="week" className="sr-only" aria-label={weekName(i)} checked={picked === i} onChange={() => setPicked(i)} />
              </label>
            ))}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button asChild className="h-11 rounded-full px-5 font-bold">
          {measure === 'words' ? <Link href="/my-meetings">{t('Practise your words', 'Ôn từ vựng')}</Link> : <Link href="/meetings">{t('Find your next class', 'Tìm buổi học tiếp theo')}</Link>}
        </Button>
        <p className="text-muted-foreground m-0 max-w-prose flex-1 basis-60 text-sm">
          {measure === 'classes' && (teaches ? t('Classes you teach are not counted here.', 'Các lớp do bạn dạy không được tính ở đây.') : t('A class counts here when you came to it.', 'Buổi học được tính ở đây khi bạn có mặt.'))}
          {measure === 'turns' && t('A turn is counted when your tutor gives you the turn to speak.', 'Một lượt nói được tính khi trợ giảng mời bạn nói.')}
          {measure === 'speaking' && t('We count the seconds you speak in class, never what you say.', 'Trang chỉ đếm số giây bạn nói trong lớp, không lưu nội dung.')}
          {measure === 'speaking' && unmeasured && t(' Some classes were not measured.', ' Một số buổi học chưa được đo.')}
          {measure === 'words' && t('Words from your tutors’ notes that you said you know.', 'Từ trong ghi chú của trợ giảng mà bạn đã thuộc.')}
        </p>
      </div>

      <Fold title={t('All numbers', 'Tất cả số liệu')} hint={t('The same 8 weeks in a table', 'Cũng 8 tuần đó, trong bảng')}>
        <div className="table-box [&_:is(td,th)]:px-1.5 sm:[&_:is(td,th)]:px-3">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('Week of', 'Tuần từ')}</th>
                <th scope="col">{name.classes}</th>
                <th scope="col">{t('Turns', 'Lượt nói')}</th>
                <th scope="col">{t('Speaking', 'Nói')}</th>
                <th scope="col">{t('Words', 'Từ')}</th>
              </tr>
            </thead>
            <tbody>
              {weeks.toReversed().map((w) => (
                <tr key={w.week}>
                  <th scope="row" className="whitespace-nowrap">{t(dayMonth(w.week), dayMonth(w.week, 'vi'))}</th>
                  {MEASURES.map((m) => <td key={m} className="tabular-nums">{w[m] === null ? <><span aria-hidden="true">–</span><span className="sr-only">{show(m, null)}</span></> : show(m, w[m])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Fold>
    </>
  );
}
