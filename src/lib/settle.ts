export type Interval = { joinedAt: number; leftAt: number | null };

const MINUTE = 60_000;
// TEMPORARY for a points test (docs/decisions.md rows 56-57): back to minMinutes 30, minStudents 3
export const RULES = { minMinutes: 5, maxMinutes: 60, minStudents: 1, stayRatio: 0.75 };

/** Sorted, non-overlapping [from, to] pairs clipped to [start, end]. */
function merge(intervals: Interval[], start: number, end: number): [number, number][] {
  const merged: [number, number][] = [];
  const clipped = intervals
    .map((i): [number, number] => [Math.max(i.joinedAt, start), Math.min(i.leftAt ?? end, end)])
    .filter(([from, to]) => to > from)
    .sort((a, b) => a[0] - b[0]);
  for (const [from, to] of clipped) {
    const last = merged.at(-1);
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return merged;
}

export function settle(input: { startsAt: number; endedAt: number; tutor: Interval[]; students: Record<string, Interval[]> }) {
  // time runs from the scheduled start; a late tutor gets no extra
  const start = input.startsAt;
  const end = Math.min(input.endedAt, start + RULES.maxMinutes * MINUTE);
  const tutor = merge(input.tutor, start, end);
  const tutorMs = tutor.reduce((sum, [from, to]) => sum + to - from, 0);

  const withTutor = (intervals: Interval[]) =>
    merge(intervals, start, end).reduce(
      (sum, [from, to]) => sum + tutor.reduce((s, [a, b]) => s + Math.max(0, Math.min(to, b) - Math.max(from, a)), 0),
      0,
    );
  const qualified = tutorMs
    ? Object.entries(input.students).filter(([, i]) => withTutor(i) >= RULES.stayRatio * tutorMs).map(([id]) => id)
    : [];

  return {
    counts: tutorMs >= RULES.minMinutes * MINUTE && qualified.length >= RULES.minStudents,
    tutorMinutes: tutorMs / MINUTE,
    qualified,
  };
}

/** Total time present, counting overlapping connections once. */
export const minutesPresent = (intervals: Interval[], openEnd: number) =>
  merge(intervals, 0, Math.max(openEnd, ...intervals.map((i) => i.leftAt ?? 0))).reduce((sum, [a, b]) => sum + b - a, 0) / MINUTE;
