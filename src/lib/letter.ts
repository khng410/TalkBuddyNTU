import 'server-only';
import { cache } from 'react';
import { challengeState } from './challenge';
import { count } from './count';
import { db } from './db';
import { AppError } from './errors';
import { gioWrites } from './gio-writes';
import { EN, type T } from './lang';
import { bookedIds, listOpenMeetings } from './meetings';
import { practiceCards, toPractise, type PracticeCard } from './practice';
import { classesOf } from './presence';
import { nearestClass } from './room-clock';
import { minutesPresent } from './settle';
import { dayVN } from './time';

const DAY = 24 * 3600_000;

export type StepKind = 'practise' | 'prepare' | 'book' | 'challenge';
/** Something this student can do right now, and where. */
export type Step = { kind: StepKind; label: string; href: string };
export type Body = {
  /** counted by us, so always true */
  opening: string;
  noticed: string;
  mistake: { line: string; why: string } | null;
  dare: string;
  step: StepKind;
};
export type Letter = { week: string; body: Body; byAi: boolean; createdAt: string };
type Attended = { id: string; topic: string; language: string; level: string; startsAt: string; minutes: number; turns: number; spokenSeconds: number | null };
/** All that Gió knows when writing, and all that the AI is ever sent. No name, no ids. */
export type Facts = {
  recent: { classes: number; minutes: number; turns: number };
  before: { classes: number; minutes: number };
  total: number;
  languages: string[];
  topics: string[];
  lines: PracticeCard[];
  cards: number;
  next: { topic: string; language: string; level: string } | null;
};

/** The Monday of that week in Vietnam, "2026-12-28". */
export function weekOf(now: Date) {
  const day = new Date(`${dayVN(now)}T00:00:00Z`);
  return new Date(day.getTime() - ((day.getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

/** Finished classes this person sat in as a student and came to, newest first. Asked once for each page: the letter and the word reef both need it. */
export const attendedClasses = cache(async (userId: string): Promise<Attended[]> => {
  const [booked, came] = await Promise.all([
    db().from('signups').select('turns, spoken_seconds, meetings!inner(id, topic, language, level, starts_at, ended_at, status)').eq('user_id', userId).eq('status', 'joined').eq('meetings.status', 'ended'),
    classesOf(userId),
  ]);
  if (booked.error) throw booked.error;
  const rows = booked.data as unknown as { turns: number; spoken_seconds: number | null; meetings: { id: string; topic: string; language: string; level: string; starts_at: string; ended_at: string } }[];
  return rows
    .filter(({ meetings: m }) => came[m.id])
    .map(({ turns, spoken_seconds, meetings: m }) => ({ id: m.id, topic: m.topic, language: m.language, level: m.level, startsAt: m.starts_at, turns, spokenSeconds: spoken_seconds, minutes: Math.round(minutesPresent(came[m.id], Date.parse(m.ended_at))) }))
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt));
});

/** `t` is only for the button's label: the letter itself is always in English, for practice. */
async function factsFor(userId: string, classes: Attended[], now: Date, t: T = EN) {
  const last = classes.slice(0, 5);
  const [notes, practise, open, mine, challenge] = await Promise.all([
    db().from('tutor_notes').select('meeting_id, words, mistakes').in('meeting_id', last.map((c) => c.id)),
    toPractise(userId),
    listOpenMeetings(),
    bookedIds(userId),
    challengeState(userId),
  ]);
  if (notes.error) throw notes.error;
  const cards = last.flatMap((c) => practiceCards(notes.data.find((n) => n.meeting_id === c.id)));
  const next = nearestClass(open.filter((m) => mine.has(m.id)), now.getTime());
  const ago = (c: Attended) => now.getTime() - Date.parse(c.startsAt);
  const sum = (list: Attended[]) => ({ classes: list.length, minutes: list.reduce((all, c) => all + c.minutes, 0), turns: list.reduce((all, c) => all + c.turns, 0) });
  const { classes: earlier, minutes } = sum(classes.filter((c) => ago(c) >= 28 * DAY && ago(c) < 56 * DAY));
  const facts: Facts = {
    recent: sum(classes.filter((c) => ago(c) < 28 * DAY)),
    before: { classes: earlier, minutes },
    total: classes.length,
    languages: [...new Set(last.map((c) => `${c.language} ${c.level}`))],
    topics: last.map((c) => c.topic),
    // mistakes first: they say most about what to work on
    lines: [...cards.filter((c) => c.kind === 'mistake'), ...cards.filter((c) => c.kind === 'word')].slice(0, 40),
    cards: practise?.cards ?? 0,
    next: next ? { topic: next.topic, language: next.language, level: next.level } : null,
  };
  const steps: Step[] = [];
  if (practise) steps.push({ kind: 'practise', label: t(`Practise ${count(practise.cards, 'card')}`, `Ôn ${practise.cards} thẻ`), href: `/meetings/${practise.id}#practise` });
  if (next) steps.push({ kind: 'prepare', label: t('Get ready for your next class', 'Chuẩn bị cho buổi học tới'), href: `/meetings/${next.id}` });
  else steps.push({ kind: 'book', label: t('Find a class', 'Tìm lớp học'), href: '/meetings' });
  if (!challenge.done) steps.push({ kind: 'challenge', label: t('Do today’s challenge', 'Làm thử thách hôm nay'), href: '/events#challenge' });
  return { facts, steps };
}

export const lineText = (c: PracticeCard) => (c.back ? `${c.front} → ${c.back}` : c.front);

function opening({ recent, before, total }: Facts) {
  const now = recent.classes
    ? `In the last 4 weeks you came to ${count(recent.classes, 'class', 'classes')} and spent ${count(recent.minutes, 'minute')} there.${recent.turns ? ` You had ${count(recent.turns, 'turn')} to speak.` : ''}`
    : `You have come to ${count(total, 'class', 'classes')} so far. The last 4 weeks were quiet, and that is fine.`;
  return before.classes && recent.classes ? `${now} In the 4 weeks before, it was ${count(before.classes, 'class', 'classes')}.` : now;
}

const DARES: Record<StepKind, (f: Facts) => string> = {
  practise: () => 'Say every card aloud once. Nobody is listening but me.',
  prepare: (f) => `Think of two sentences for “${f.next!.topic}” and say them aloud before the class.`,
  book: () => 'Book one class, and say something in its first five minutes.',
  challenge: () => 'Do one daily challenge. It takes two minutes.',
};

/** The letter without AI: our own words, picked by what the student did. */
export function rulesLetter(facts: Facts, steps: Pick<Step, 'kind'>[]): Body {
  const step = steps[0].kind;
  const mistake = facts.lines.find((c) => c.kind === 'mistake' && c.back);
  return {
    opening: opening(facts),
    noticed: `${facts.recent.classes ? 'Your newest class' : 'Your last class'} was “${facts.topics[0]}”. Every class you come to makes the next one easier to start.`,
    mistake: mistake ? { line: lineText(mistake), why: 'Your tutor wrote this down after a class. Say the correct sentence aloud three times.' } : null,
    dare: DARES[step](facts),
    step,
  };
}

/** What the AI wrote, if we can stand behind it; otherwise null, and the letter by our rules stays. */
export function checkLetter(raw: unknown, facts: Facts, steps: Pick<Step, 'kind'>[]): Body | null {
  if (!raw || typeof raw !== 'object') return null;
  const { noticed, mistake_line, why, dare, step } = raw as Record<string, unknown>;
  const text = (value: unknown, max: number) => {
    const plain = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
    return plain.length >= 10 && plain.length <= max && !/https?:|www\.|<\/?[a-z]|\*\*/i.test(plain) ? plain : null;
  };
  const chosen = steps.find((s) => s.kind === step);
  const [seen, act] = [text(noticed, 600), text(dare, 240)];
  if (!seen || !act || !chosen) return null;
  let mistake: Body['mistake'] = null;
  if (mistake_line !== 0) {
    // a number from our own list, so a mistake nobody made cannot be quoted
    const line = Number.isInteger(mistake_line) ? facts.lines[(mistake_line as number) - 1] : undefined;
    const reason = text(why, 300);
    if (line?.kind !== 'mistake' || !reason) return null;
    mistake = { line: lineText(line), why: reason };
  }
  return { opening: opening(facts), noticed: seen, mistake, dare: act, step: chosen.kind };
}

/** This week's letter: written once, on the first opening. */
export async function openLetter(userId: string, now = new Date()) {
  const classes = await attendedClasses(userId);
  if (!classes.length) throw new AppError('Your first letter comes after your first class');
  const { facts, steps } = await factsFor(userId, classes, now);
  const key = { user_id: userId, week: weekOf(now) };
  // our own letter goes in first: whatever happens to the AI there is one, and only whoever put it in may call the AI
  const first = await db().from('letters').upsert({ ...key, body: rulesLetter(facts, steps) }, { onConflict: 'user_id,week', ignoreDuplicates: true }).select('week');
  if (first.error) throw first.error;
  if (!first.data.length) return;
  // read here, not taken from the page: it may have been switched off a moment ago
  const choice = await db().from('profiles').select('letter_ai').eq('id', userId).single();
  if (choice.error) throw choice.error;
  if (choice.data.letter_ai !== true) return;
  const body = checkLetter(await gioWrites(facts, steps.map((s) => s.kind)), facts, steps);
  if (!body) return;
  const { error } = await db().from('letters').update({ body, by_ai: true }).match(key);
  if (error) throw error;
}

export async function setLetterAi(userId: string, on: boolean) {
  const { error } = await db().from('profiles').update({ letter_ai: on }).eq('id', userId);
  if (error) throw error;
}

/** What My classes shows of the letters; null for someone who has not been to a class as a student. */
export async function letterBox(userId: string, now = new Date(), t: T = EN) {
  const classes = await attendedClasses(userId);
  if (!classes.length) return null;
  const { data, error } = await db().from('letters').select('week, body, by_ai, created_at').eq('user_id', userId).order('week', { ascending: false });
  if (error) throw error;
  const letters: Letter[] = data.map((l) => ({ week: l.week, body: l.body, byAi: l.by_ai, createdAt: l.created_at }));
  const current = letters[0]?.week === weekOf(now) ? letters[0] : null;
  // the button is worked out anew: cards may be practised by now, or a class booked
  const steps = current ? (await factsFor(userId, classes, now, t)).steps : [];
  return { current, older: current ? letters.slice(1) : letters, step: steps.find((s) => s.kind === current?.body.step) ?? steps[0] ?? null };
}
