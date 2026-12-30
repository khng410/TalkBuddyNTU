import Link from 'next/link';
import { Empty } from '@/components/empty';
import { WeekSea } from '@/components/week-sea';
import { count } from '@/lib/count';
import { getT, type T } from '@/lib/lang';
import { MEASURES, progressOf, type Measure, type Sums } from '@/lib/progress';
import { formatDay } from '@/lib/time';
import { cn } from '@/lib/utils';
import { signedIn } from '@/lib/web';

const names = (t: T): Record<Measure, string> => ({
  classes: t('Classes', 'Buổi học'),
  turns: t('Turns to speak', 'Lượt nói'),
  speaking: t('Speaking time', 'Thời lượng nói'),
  words: t('Words learned', 'Từ đã học'),
});

/** "45 sec", "12 min", "1 h 5 min" */
function duration(seconds: number, t: T) {
  if (seconds < 60) return t(`${seconds} sec`, `${seconds} giây`);
  const all = Math.round(seconds / 60);
  const [h, m] = [Math.floor(all / 60), all % 60];
  const min = t(`${m} min`, `${m} phút`);
  return h ? `${t(`${h} h`, `${h} giờ`)}${m ? ` ${min}` : ''}` : min;
}

const shown = (measure: Measure, value: number | null, t: T) =>
  value === null ? t('not measured', 'chưa đo') : measure === 'speaking' ? duration(value, t) : String(value);

/** Said plainly, with no praise and no blame: fewer classes in a week is not a mistake. */
function change(measure: Measure, now: Sums, before: Sums, t: T) {
  const [a, b] = [now[measure], before[measure]];
  if (a === null || b === null) return t('nothing to compare yet', 'chưa có gì để so sánh');
  if (a === b) return t('same as last week', 'bằng tuần trước');
  const by = shown(measure, Math.abs(a - b), t);
  return a > b ? t(`${by} more than last week`, `nhiều hơn tuần trước ${by}`) : t(`${by} less than last week`, `ít hơn tuần trước ${by}`);
}

export default async function MyProgress({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const user = await signedIn('/progress');
  const [{ show }, progress, t] = await Promise.all([searchParams, progressOf(user.id), getT()]);
  const name = names(t);
  const heading = (
    <>
      <h1>{t('My progress', 'Tiến bộ của tôi')}</h1>
      <p className="text-muted-foreground mt-0">{t('Only you can see this page.', 'Chỉ bạn xem được trang này.')}</p>
    </>
  );
  if (!progress) {
    return (
      <>
        {heading}
        <Empty title={t('Your progress starts with your first class.', 'Tiến bộ của bạn bắt đầu từ buổi học đầu tiên.')}>
          <Link href="/meetings" className="inline-block py-3">{t('Find a class', 'Tìm lớp học')}</Link>
        </Empty>
      </>
    );
  }
  const { total, weeks, unmeasured } = progress;
  const measure = MEASURES.find((m) => m === show) ?? 'classes';
  const [last, current] = weeks.slice(-2);
  const totals = [
    t(count(total.classes, 'class', 'classes'), `${total.classes} buổi học`),
    t(`${duration(total.minutes * 60, t)} in class`, `${duration(total.minutes * 60, t)} trong lớp`),
    ...(total.speaking === null ? [] : [t(`${duration(total.speaking, t)} speaking`, `${duration(total.speaking, t)} nói`)]),
    t(count(total.turns, 'turn'), `${total.turns} lượt nói`),
    t(`${count(total.words, 'word')} learned`, `${total.words} từ đã học`),
  ];
  return (
    <>
      {heading}
      <p className="text-lg"><span className="font-bold">{t('So far:', 'Đến nay:')}</span> {totals.map((one, i) => <span key={i}>{i > 0 && ' · '}<span className="whitespace-nowrap">{one}</span></span>)}</p>

      <h2>{t('This week so far', 'Tuần này đến giờ')}</h2>
      <nav aria-label={t('What the sea shows', 'Số liệu hiển thị trên biển')} className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {MEASURES.map((m) => (
          <Link
            key={m}
            href={`/progress?show=${m}`}
            scroll={false}
            aria-current={m === measure ? 'true' : undefined}
            className={cn('bg-card text-card-foreground block! rounded-2xl border p-3 text-left no-underline sm:p-4', m === measure ? 'border-primary ring-primary ring-1' : 'hover:bg-accent')}
          >
            <span className="block text-sm font-semibold">{name[m]}</span>
            <span className="block text-xl font-bold">{shown(m, current[m], t)}</span>
            <span className="text-muted-foreground block text-sm">{change(m, current, last, t)}</span>
          </Link>
        ))}
      </nav>

      <WeekSea
        title={t(`${name[measure]}, last 8 weeks`, `${name[measure]}, 8 tuần gần đây`)}
        unit={measure === 'speaking' ? t('In minutes', 'Tính bằng phút') : undefined}
        now={t('Now', 'Tuần này')}
        weeks={weeks.map((w) => ({ week: w.week, value: w[measure] }))}
        minutes={measure === 'speaking'}
      />
      <div className="text-muted-foreground max-w-prose text-sm">
        <p>{t('A turn is counted when your tutor gives you the turn to speak. Classes you teach are not counted here.', 'Một lượt nói được tính khi trợ giảng mời bạn nói. Các lớp do bạn dạy không được tính ở đây.')}</p>
        {unmeasured && <p>{t('Some classes have no speaking time, because the site did not measure it then.', 'Một số buổi học chưa có thời lượng nói vì khi đó trang chưa đo.')}</p>}
      </div>

      <details className="my-6">
        <summary className="text-primary w-fit cursor-pointer py-2 font-semibold">{t('Show all numbers in a table', 'Xem tất cả số liệu trong bảng')}</summary>
        <div className="table-box">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('Week from', 'Tuần từ')}</th>
                {MEASURES.map((m) => <th key={m} scope="col">{name[m]}</th>)}
              </tr>
            </thead>
            <tbody>
              {weeks.toReversed().map((w) => (
                <tr key={w.week}>
                  <th scope="row" className="whitespace-nowrap">{formatDay(w.week)}</th>
                  {MEASURES.map((m) => <td key={m}>{shown(m, w[m], t)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p><Link href="/my-meetings" className="inline-block py-3">{t('Go to my classes', 'Đến lớp của tôi')}</Link></p>
    </>
  );
}
