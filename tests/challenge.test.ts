import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { challengeState, finishChallenge, quizOf, taskOf } from '@/lib/challenge';
import { createMeeting } from '@/lib/meetings';
import { createItem } from '@/lib/shop';
import { bookAndConfirm, createUser, meetingInput, resetDb, sql } from './helpers';
import { dayVN } from '@/lib/time';

type User = Awaited<ReturnType<typeof createUser>>;
let owner: User;
let user: User;

const legendary = (shop = 'student') =>
  createItem(owner.id, { shop, type: 'badge', name: `L${Math.random()}`, rarity: 'legendary', look: '⭐' });
const at = (ticks: number, who = user) =>
  sql(`update profiles set ticks = $2, tick_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3 where id = $1`, [who.id, ticks]);
const held = async (who = user) => (await sql('select item_id from inventory where user_id = $1', [who.id])).map((r) => r.item_id);
/** A day on which the task is the one named. */
const dayFor = (task: string) => ['2027-01-01', '2027-01-02', '2027-01-03'].find((d) => taskOf(d) === task)!;
const right = (day: string) => quizOf(day, true).map((q) => q.answer!);
const quiz = (who = user, day = dayVN(new Date())) => finishChallenge(who.id, { task: 'quiz', answers: right(day) }, day);

describe('daily challenge', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    await sql('truncate public.items cascade');
    owner = await createUser({ adminLevel: 'owner' });
    user = await createUser();
  });

  test('the three tasks take turns', () => {
    expect(new Set(['2027-01-01', '2027-01-02', '2027-01-03'].map(taskOf))).toEqual(new Set(['speak', 'quiz', 'book']));
    expect(taskOf('2027-01-04')).toBe(taskOf('2027-01-01'));
  });

  test('the answers are not sent with the questions', () => {
    const questions = quizOf('2027-01-01');
    expect(questions).toHaveLength(3);
    for (const q of questions) expect(q.answer).toBeUndefined();
  });

  test('one tick a day, also from two tabs at once; no reset after a gap', async () => {
    await at(3);
    const answers = await Promise.all([quiz(), quiz()]);
    expect(answers.filter((a) => 'counted' in a && a.counted)).toHaveLength(1);
    expect(await challengeState(user.id)).toEqual({ ticks: 4, done: true });
  });

  test('a wrong answer gives no tick and says which', async () => {
    const day = dayVN(new Date());
    const answers = right(day);
    answers[1] = 'no';
    expect(await finishChallenge(user.id, { task: 'quiz', answers }, day)).toEqual({ wrong: [1] });
    expect(await challengeState(user.id)).toEqual({ ticks: 0, done: false });
  });

  test('the 7th tick gives one unowned legendary and the ticks start again', async () => {
    const [first, second] = [await legendary(), await legendary()];
    await createItem(owner.id, { shop: 'student', type: 'badge', name: 'plain', rarity: 'normal', look: '⭐' });
    await sql('insert into inventory (user_id, item_id) values ($1, $2)', [user.id, first]);
    await at(6);
    const answer = await quiz();
    expect('gift' in answer && answer.gift?.id).toBe(second);
    expect(await held()).toHaveLength(2);
    expect((await challengeState(user.id)).ticks).toBe(0);
    expect(await sql(`select 1 from audit where action = 'gift.challenge'`)).not.toHaveLength(0);
  });

  test('with no item left the 7 ticks wait; tutor items are only for tutors', async () => {
    await legendary('tutor');
    await at(6);
    await quiz();
    expect((await challengeState(user.id)).ticks).toBe(7);
    expect(await held()).toHaveLength(0);
    const tutor = await createUser({ tutorStatus: 'approved' });
    await at(6, tutor);
    await quiz(tutor);
    expect(await held(tutor)).toHaveLength(1);
  });

  test('speaking and booking only count on their own day; the quiz always does', async () => {
    await expect(finishChallenge(user.id, { task: 'speak' }, dayFor('quiz'))).rejects.toThrow('not today');
    await expect(finishChallenge(user.id, { task: 'book' }, dayFor('speak'))).rejects.toThrow('not today');
    expect(await finishChallenge(user.id, { task: 'speak' }, dayFor('speak'))).toMatchObject({ counted: true });
  });

  test('booking counts only with a seat confirmed that day', async () => {
    // the rotation day is fixed; the seat must be confirmed on that same day
    const bookDay = dayFor('book');
    await expect(finishChallenge(user.id, { task: 'book' }, bookDay)).rejects.toThrow('Book a class first');
    const tutor = await createUser({ tutorStatus: 'approved' });
    await bookAndConfirm(user.id, await createMeeting(tutor.id, meetingInput()));
    await sql('update signups set confirmed_at = $2 where user_id = $1', [user.id, `${bookDay}T08:00:00+07:00`]);
    expect(await finishChallenge(user.id, { task: 'book' }, bookDay)).toMatchObject({ counted: true });
  });
});
