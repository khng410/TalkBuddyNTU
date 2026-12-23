import 'server-only';
import { db, rpc } from './db';
import { AppError } from './errors';
import { QUIZ } from './quiz';
import type { Item } from './shop';
import { dayVN } from './time';

export type Task = 'speak' | 'quiz' | 'book';
export type Question = { text: string; options: string[]; answer?: string };
export type Attempt = { task: 'speak' } | { task: 'book' } | { task: 'quiz'; answers: string[] };

/** Days since 1970: what today's task, card and questions are picked by, the same for everyone. */
export const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
export const taskOf = (day: string): Task => (['speak', 'quiz', 'book'] as const)[dayNumber(day) % 3];

/** The day's three questions. The options are sorted, so their order gives nothing away. */
export function quizOf(day: string, withAnswers = false): Question[] {
  return [0, 1, 2].map((i) => {
    const [text, answer, ...wrong] = QUIZ[(dayNumber(day) * 3 + i) % QUIZ.length];
    return { text, options: [answer, ...wrong].sort(), ...(withAnswers && { answer }) };
  });
}

export async function challengeState(userId: string) {
  const { data, error } = await db().from('profiles').select('ticks, tick_day').eq('id', userId).single();
  if (error) throw error;
  return { ticks: data.ticks as number, done: data.tick_day === dayVN(new Date()) };
}

export async function bookedOn(userId: string, day: string) {
  const from = Date.parse(`${day}T00:00:00+07:00`);
  const { count, error } = await db().from('signups').select('*', { count: 'exact', head: true }).eq('user_id', userId)
    .eq('status', 'joined').gte('confirmed_at', new Date(from).toISOString()).lt('confirmed_at', new Date(from + 86_400_000).toISOString());
  if (error) throw error;
  return count! > 0;
}

/**
 * Checks what was done and gives today's tick. The quiz is accepted every day; speaking and booking only on their own.
 * Speaking is taken on trust: the recording never leaves the device.
 */
export async function finishChallenge(userId: string, attempt: Attempt, day = dayVN(new Date())) {
  if (attempt.task === 'quiz') {
    const wrong = quizOf(day, true).flatMap((q, i) => (attempt.answers?.[i] === q.answer ? [] : [i]));
    if (wrong.length) return { wrong };
  } else {
    if (attempt.task !== taskOf(day)) throw new AppError('That is not today’s challenge');
    if (attempt.task === 'book' && !(await bookedOn(userId, day))) throw new AppError('Book a class first');
  }
  return rpc<{ counted: boolean; gift: Item | null }>('tick', { p_user: userId });
}
