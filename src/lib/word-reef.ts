import { EN, type T } from './lang';
import type { PracticeCard } from './practice';

/** How well one word is known: step 0 is new, then one step for each time it came back. `due` is a day in Vietnam, null when it does not come back. */
export type Memory = { step: number; due: string | null };
export type Word = PracticeCard & Memory & { key: string };
export type ReefClass = { id: string; topic: string; words: Word[] };
export type RoundCard = PracticeCard & { key: string; classId: string; topic: string };
export type Coral = { id: string; topic: string; size: number; full: boolean; due: number; fresh: number };

/** Days until a word comes back, after each time it was known at once. After the last one it rests. */
const GAPS = [3, 7, 21, 60];
const ROUND = 10;

const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 24 * 3600_000).toISOString().slice(0, 10);

/** On this step from today: when the word comes back. */
export const waiting = (step: number, today: string): Memory => ({ step, due: GAPS[step - 1] ? addDays(today, GAPS[step - 1]) : null });

/** After "I know it": one step further, or from the start when it needed "Again" first. */
export const known = (word: Memory, atOnce: boolean, today: string) => waiting(atOnce ? word.step + 1 : 1, today);

export const isDue = ({ step, due }: Memory, today: string) => step === 0 || (due !== null && due <= today);

/** What to draw for one class. Sizes: 0 bud, 1 small, 2 large, 3 full. It grows with the words known at least once, so it never shrinks for waiting ones. */
export function coral({ id, topic, words }: ReefClass, today: string): Coral {
  const fresh = words.filter((w) => w.step === 0).length;
  const share = 1 - fresh / words.length;
  return { id, topic, size: share === 1 ? 3 : share >= 0.5 ? 2 : share > 0 ? 1 : 0, full: fresh === 0, due: words.filter((w) => w.step > 0 && isDue(w, today)).length, fresh };
}

/** The state of a coral in words: "8 new", "3 today" or "all known". */
export const coralState = ({ due, fresh }: Coral, t: T = EN) => (due ? t(`${due + fresh} today`, `${due + fresh} hôm nay`) : fresh ? t(`${fresh} new`, `${fresh} từ mới`) : t('all known', 'đã thuộc hết'));

/** `classes` newest first. */
export function wordReef(classes: ReefClass[], today: string) {
  const all = classes.flatMap(({ id, topic, words }) => words.map((w) => ({ ...w, classId: id, topic })));
  // sort() keeps the order of equals, so new words stay newest class first
  const round = all.filter((w) => isDue(w, today)).sort((a, b) => (a.due ?? '').localeCompare(b.due ?? '')).slice(0, ROUND);
  const later = all.flatMap((w) => (w.due && w.due > today ? w.due : [])).sort();
  return {
    corals: classes.map((c) => coral(c, today)),
    round: round.map(({ key, kind, front, back, classId, topic }): RoundCard => ({ key, kind, front, back, classId, topic })),
    next: later.length ? { day: later[0], words: later.filter((day) => day === later[0]).length } : null,
  };
}

export type Reef = ReturnType<typeof wordReef>;
