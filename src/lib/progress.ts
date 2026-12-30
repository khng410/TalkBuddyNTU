import 'server-only';
import { attendedClasses, weekOf } from './letter';
import { learnedWords } from './word-memory';

export const MEASURES = ['classes', 'turns', 'speaking', 'words'] as const;
export type Measure = (typeof MEASURES)[number];
/** Speaking is in seconds; null when there were classes but none of them was measured. */
export type Sums = { classes: number; turns: number; speaking: number | null; minutes: number; words: number };
type Held = { startsAt: string; turns: number; minutes: number; spokenSeconds: number | null };

const WEEKS = 8;
const WEEK = 7 * 24 * 3600_000;

function sums(classes: Held[], words: number): Sums {
  const measured = classes.flatMap((c) => c.spokenSeconds ?? []);
  const add = (list: number[]) => list.reduce((a, b) => a + b, 0);
  return {
    classes: classes.length,
    turns: add(classes.map((c) => c.turns)),
    speaking: classes.length && !measured.length ? null : add(measured),
    minutes: add(classes.map((c) => c.minutes)),
    words,
  };
}

/** Everything so far, and each of the last 8 weeks (Monday to Sunday in Vietnam, oldest first). `learned`: when each word was learned, null when nobody knows. */
export function weekly(classes: Held[], learned: (string | null)[], now: Date) {
  const weeks = Array.from({ length: WEEKS }, (_, i) => weekOf(new Date(now.getTime() - (WEEKS - 1 - i) * WEEK)));
  return {
    total: sums(classes, learned.length),
    unmeasured: classes.some((c) => c.spokenSeconds === null),
    weeks: weeks.map((week) => ({
      week,
      ...sums(classes.filter((c) => weekOf(new Date(c.startsAt)) === week), learned.filter((at) => at && weekOf(new Date(at)) === week).length),
    })),
  };
}
export type Progress = ReturnType<typeof weekly>;

/** Null before the first class as a student. */
export async function progressOf(userId: string, now = new Date()) {
  const classes = await attendedClasses(userId);
  return classes.length ? weekly(classes, await learnedWords(userId), now) : null;
}
