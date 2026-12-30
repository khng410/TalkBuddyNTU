import Link from 'next/link';
import { getT } from '@/lib/lang-server';
import { Boat } from '@/components/voyage';
import { islandSize, samePlace, type Chart } from '@/lib/sea-chart';
import { count } from '@/lib/count';
import { languageName, LEVELS } from '@/lib/tutor-options';

const ink = { stroke: 'var(--line)', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/** Drawn for 44 pixels: `size` goes from 0 (sand) to 3 (a hut). */
function Isle({ size, className }: { size: number; className: string }) {
  return (
    <svg viewBox="0 0 56 44" className={className} aria-hidden="true" {...ink}>
      <ellipse cx="28" cy="39.500" rx="27" ry="4" fill="#fffdf6" fillOpacity="0.55" stroke="none" />
      <path d="M2 39.500Q7 27 22 27q8 0 13-1.500Q50 24 54 39.500z" fill="var(--sand)" />
      {size >= 1 && (
        <>
          <path d="M35 29q4-9 0-17" fill="none" strokeWidth="5" />
          <path d="M35 29q4-9 0-17" fill="none" stroke="#a9744f" strokeWidth="2.400" />
          <path d="M35 12Q24 4 17 16q9-3 18-4Q31-1 21 3q9 2 14 9Q41-1 50 5q-10 0-15 7q12-3 18 8q-9-5-18-8z" fill="#4cc27a" strokeWidth="1" />
        </>
      )}
      {size >= 2 && (
        <>
          <path d="M15 34l-2-13" fill="none" />
          <path d="M3 23Q5 12 13 12t10 8q-10-1-20 3z" fill="#ff7a59" />
        </>
      )}
      {size >= 3 && (
        <>
          <path d="M19 37V27h11v10z" fill="#d9a56a" />
          <path d="M16 28l8.500-9l8.500 9z" fill="#c0603f" />
          <path d="M23 37v-5.500h3.500V37z" fill="var(--line)" stroke="none" />
        </>
      )}
    </svg>
  );
}

const Flag = ({ className }: { className: string }) => (
  <svg viewBox="0 0 44 44" className={className} aria-hidden="true" {...ink}>
    <path d="M20 33V6" fill="none" strokeWidth="5" />
    <path d="M20 33V6" fill="none" stroke="#fffdf6" strokeWidth="2.200" />
    <path d="M20 6q8-3 16 2q-5 3-4 9q-6-3-12 0z" fill="#ffb627" />
    <path d="M12 32h16l-3 7H15z" fill="#e5484d" />
    <path d="M6 40q5-4 10 0t10 0t10 0" fill="none" stroke="#fffdf6" strokeWidth="2" />
  </svg>
);

/** A lifebuoy: somebody is waiting for you there. */
const Ring = ({ className }: { className: string }) => (
  <svg viewBox="0 0 44 44" className={className} aria-hidden="true" fill="none">
    <circle cx="22" cy="22" r="11" stroke="var(--line)" strokeWidth="10" />
    <circle cx="22" cy="22" r="11" stroke="#fffdf6" strokeWidth="7" />
    <circle cx="22" cy="22" r="11" stroke="#e5484d" strokeWidth="7" pathLength="8" strokeDasharray="1 1" strokeDashoffset="0.500" />
  </svg>
);

const mark = 'relative grid min-h-11 w-full max-w-16 sm:max-w-20 place-items-center rounded-xl outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-[#fffdf6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#14213d]';

/** Each language is a coast on the left, and its levels lie further and further out to sea. */
export async function SeaChart({ coasts, elsewhere, here }: Chart & { here: { language: string; level: string } | null }) {
  const t = await getT();
  const cells = coasts.flatMap((c) => c.cells);
  const columns = 'grid grid-cols-6 pl-[22px] sm:pl-36';
  return (
    <section aria-labelledby="sea-chart" className="sea-chart my-6">
      <h2 id="sea-chart" className="m-0">{t('Your sea chart', 'Hải đồ của bạn')}</h2>
      <p className="text-muted-foreground m-0 mt-1">{t('Levels are the class’s level, not a grade for you.', 'Trình độ ở đây là của lớp, không phải điểm chấm cho bạn.')}</p>

      <div aria-hidden="true" className={`${columns} mt-3 pb-1 text-center text-sm font-bold`}>
        {LEVELS.map((level) => <span key={level}>{level}</span>)}
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-[var(--shallow)]">
        <div aria-hidden="true" className="absolute inset-0">
          <div className={`${columns} h-full`}>
            {LEVELS.map((level, i) => (
              <span key={level} className="-ml-px" style={{ background: `color-mix(in oklab, var(--deep) ${i * 20}%, var(--shallow))` }} />
            ))}
          </div>
          <div className="seigaiha absolute inset-0 opacity-70 dark:opacity-35" />
          {/* the land, with foam along it */}
          <div className="absolute inset-y-0 left-0 w-[26px] sm:w-37">
            <div className="absolute inset-y-0 right-4 left-0 bg-[var(--sand)]" />
            <svg className="absolute right-0 h-full w-[17px]">
              <pattern id="coast" width="17" height="48" patternUnits="userSpaceOnUse">
                <path d="M9 0q8 12 1 24t-1 24" fill="none" stroke="#fffdf6" strokeOpacity="0.7" strokeWidth="2.500" />
                <path d="M0 0H5q8 12 1 24t-1 24H0z" fill="var(--sand)" />
                <path d="M5 0q8 12 1 24t-1 24" fill="none" stroke="var(--line)" strokeWidth="1.600" />
              </pattern>
              <rect width="17" height="100%" fill="url(#coast)" />
            </svg>
          </div>
        </div>

        {coasts.map((coast) => (
          <section key={coast.language} aria-label={`${languageName(coast.language, t)}${coast.isNew ? t(', a new coast', ', bờ biển mới') : ''}`} className="relative pt-9 pb-2 sm:py-3">
            {/* a phone has no room on the land, so there the name stands on a cape */}
            <h3 className="absolute top-2 left-0 m-0 rounded-r-full border-[1.6px] border-l-0 border-[var(--line)] bg-[var(--sand)] py-0.5 pr-3 pl-3 text-sm font-bold text-[#14213d] sm:inset-y-0 sm:w-32 sm:content-center sm:border-0 sm:bg-transparent sm:p-0 sm:pl-4 sm:text-base">
              {languageName(coast.language, t)}
              {coast.isNew && <span className="font-medium sm:block sm:text-sm"><span className="sm:hidden">: </span>{t('a new coast', 'bờ biển mới')}</span>}
            </h3>
            <ul className={`${columns} m-0 min-h-16 list-none items-end p-0`}>
              {coast.cells.map((c, i) => {
                const spot = `${languageName(coast.language, t)} ${c.level}`;
                const current = samePlace(here, { language: coast.language, level: c.level });
                if (!c.been && !c.booked && !c.open) return null;
                return (
                  <li key={c.level} className="grid justify-items-center" style={{ gridColumn: i + 1, gridRow: 1 }}>
                    {c.booked && (
                      <Link data-slot="chart" href={`/meetings/${c.booked.id}`} aria-label={`${spot}: ${c.booked.count === 1 ? t('your booked class', 'lớp bạn đã đặt') : t(`your next booked class, of ${c.booked.count}`, `lớp gần nhất trong ${c.booked.count} lớp bạn đã đặt`)}`} className={mark}>
                        <Flag className="size-11" />
                      </Link>
                    )}
                    {c.been > 0 && (
                      <Link
                        data-slot="chart"
                        href={`/my-meetings?${new URLSearchParams({ language: coast.language, level: c.level })}#classes`}
                        aria-label={`${spot}: ${t(`you came to ${count(c.been, 'class', 'classes')}`, `bạn đã học ${c.been} buổi`)}${c.latest ? t(', your latest class', ', có buổi gần nhất') : ''}. ${t('Show in the list', 'Xem trong danh sách')}`}
                        aria-current={current || undefined}
                        className={`${mark} pb-3 ${current ? 'bg-[#fffdf6]/25 outline-2! outline-[#ffb627]! outline-solid!' : ''}`}
                      >
                        <Isle size={islandSize(c.been)} className="w-full" />
                        {c.latest && <span className="absolute bottom-0 -left-1"><Boat className="sea-rock w-6 sm:w-7" /></span>}
                        <span className={`absolute right-0.5 bottom-0 min-w-5.5 rounded-full border-[1.6px] border-[var(--line)] px-1 text-center text-sm/5 font-bold tabular-nums ${current ? 'bg-[#ffb627] text-[#14213d]' : 'bg-[var(--plate)] text-[#14213d]'}`}>{c.been}</span>
                      </Link>
                    )}
                    {/* one mark is all a phone has room for: on an island, the open class is linked above its list */}
                    {c.open && !c.been && !c.booked && (
                      <Link data-slot="chart" href={c.open.href} aria-label={`${spot}: ${t(count(c.open.count, 'open class', 'open classes'), `${c.open.count} lớp đang mở`)}. ${t('Find a class', 'Tìm lớp')}`} className={mark}>
                        <Ring className="size-11" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <ul className="m-0 mt-3 flex list-none flex-wrap items-center gap-x-5 gap-y-1 p-0 text-sm">
        {cells.some((c) => c.been) && <li className="flex items-center gap-2"><Isle size={1} className="w-8" />{t('Been here. Grows at 2, 4 and 8 classes', 'Đã đến. Đảo lớn thêm khi đủ 2, 4 và 8 buổi')}</li>}
        {cells.some((c) => c.latest) && <li className="flex items-center gap-2"><Boat className="w-6" />{t('Your latest class', 'Buổi học gần nhất')}</li>}
        {cells.some((c) => c.booked) && <li className="flex items-center gap-1"><Flag className="size-8" />{t('Booked', 'Đã đặt chỗ')}</li>}
        {cells.some((c) => c.open && !c.been && !c.booked) && <li className="flex items-center gap-1"><Ring className="size-8" />{t('Open class', 'Lớp đang mở')}</li>}
      </ul>
      {elsewhere > 0 && <p className="text-muted-foreground m-0 mt-2 text-sm">{t(`${count(elsewhere, 'more class', 'more classes')} in the list, with another language or level.`, `Còn ${elsewhere} lớp trong danh sách, thuộc ngôn ngữ hoặc trình độ khác.`)}</p>}
    </section>
  );
}
