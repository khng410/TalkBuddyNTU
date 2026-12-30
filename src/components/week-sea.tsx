import { Boat } from './voyage';

const HEIGHT = 208;
/** Sea level for nothing at all, and the highest wave, from the top. */
const [LOW, HIGH] = [168, 76];

/** The last weeks as one sea: the higher the wave, the more that week. The boat sits on this week. The table under it says the same. */
export function WeekSea({ title, unit, now, weeks, minutes }: { title: string; unit?: string; now: string; weeks: { week: string; value: number | null }[]; minutes?: boolean }) {
  const most = Math.max(...weeks.map((w) => w.value ?? 0));
  const tops = weeks.map((w) => LOW - (most ? (w.value ?? 0) / most : 0) * (LOW - HIGH));
  const x = (i: number) => (i + 0.5) * 100;
  // flat at every week, so the curve never rises above or sinks below a real number
  const waves = tops.slice(1).map((y, i) => `C${x(i) + 50} ${tops[i]} ${x(i) + 50} ${y} ${x(i + 1)} ${y}`).join('');
  const surface = `M-10 ${tops[0]}H50${waves}H${weeks.length * 100 + 10}`;
  const label = (value: number | null) => (value === null ? '–' : minutes && value ? (value < 30 ? '<1' : String(Math.round(value / 60))) : String(value));
  return (
    <section aria-label={title} className="sea-chart my-8">
      <h2 className="mb-0">{title}</h2>
      {unit && <p className="text-muted-foreground m-0 text-sm">{unit}</p>}
      <div aria-hidden="true" className="mt-3">
        <div className="bg-card relative overflow-hidden rounded-2xl" style={{ height: HEIGHT }}>
          {/* starts below the rounded corners, or its colour would show through them */}
          <div className="absolute inset-x-0 bottom-0 bg-[var(--deep)]" style={{ top: HIGH - 8 }}>
            <div className="seigaiha absolute inset-0 opacity-70 dark:opacity-35" />
          </div>
          {/* the sky is what is drawn: under it the fish-scale waves keep their shape at any width */}
          <svg viewBox={`0 0 ${weeks.length * 100} ${HEIGHT}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d={`${surface}V-10H-10Z`} fill="var(--card)" />
            <path d={surface} fill="none" stroke="var(--line)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          {weeks.map((w, i) => {
            const current = i === weeks.length - 1;
            return (
              <div key={w.week} className="absolute grid -translate-x-1/2 -translate-y-full justify-items-center" style={{ left: `${(x(i) / weeks.length)}%`, top: tops[i] }}>
                <span className={`text-foreground tabular-nums ${current ? 'text-lg font-extrabold' : 'pb-1 text-sm font-semibold'}`}>{label(w.value)}</span>
                {current && <Boat className="sea-rock -mb-1 w-8" />}
              </div>
            );
          })}
        </div>
        <div className="grid pt-2 text-center text-xs sm:text-sm" style={{ gridTemplateColumns: `repeat(${weeks.length}, 1fr)` }}>
          {weeks.map((w, i) => (i === weeks.length - 1 ? <b key={w.week}>{now}</b> : <span key={w.week} className="text-muted-foreground tabular-nums">{Number(w.week.slice(8))}/{Number(w.week.slice(5, 7))}</span>))}
        </div>
      </div>
    </section>
  );
}
