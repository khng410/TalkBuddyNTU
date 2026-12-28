import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import Anthropic from '@anthropic-ai/sdk';
import { checkLetter, letterBox, openLetter, rulesLetter, setLetterAi, weekOf, type Facts } from '@/lib/letter';
import { saveStudentNote, saveTutorNotes, sendChat } from '@/lib/memo';
import { createMeeting } from '@/lib/meetings';
import { bookAndConfirm, createUser, inHours, meetingInput, resetDb, sql } from './helpers';

const parse = vi.hoisted(() => vi.fn());
vi.mock('@anthropic-ai/sdk', async (original) => {
  const real = await original<typeof import('@anthropic-ai/sdk')>();
  return { ...real, default: Object.assign(vi.fn(function () { return { messages: { parse } }; }), { APIError: real.default.APIError }) };
});

const good = { noticed: 'Your tutors often write about the past.', mistake_line: 1, why: 'Yesterday is over, so the verb changes.', dare: 'Tell a friend what you ate yesterday.', step: 'practise' };
const says = (over = {}, stop_reason = 'end_turn') => parse.mockResolvedValue({ stop_reason, usage: {}, parsed_output: { ...good, ...over } });

const facts: Facts = {
  recent: { classes: 3, minutes: 112, turns: 0 }, before: { classes: 1, minutes: 40 }, total: 4, languages: ['English B1'], topics: ['Travel'],
  lines: [{ kind: 'mistake', front: 'I go yesterday', back: 'I went yesterday' }, { kind: 'word', front: 'menu', back: 'thực đơn' }], cards: 2, next: null,
};
const steps = [{ kind: 'practise' as const }, { kind: 'book' as const }];

test('the week starts on Monday, Vietnam time', () => {
  expect(weekOf(new Date('2026-12-27T16:59:00Z'))).toBe('2026-12-21'); // Sunday 23:59
  expect(weekOf(new Date('2026-12-27T17:00:00Z'))).toBe('2026-12-28'); // Monday 00:00
  expect(weekOf(new Date('2027-01-02T03:00:00Z'))).toBe('2026-12-28');
});

describe('the words of a letter', () => {
  test('by our rules: true numbers, the first step, the tutor’s own line', () => {
    const body = rulesLetter(facts, steps);
    expect(body.opening).toBe('In the last 4 weeks you came to 3 classes and spent 112 minutes there. In the 4 weeks before, it was 1 class.');
    expect(body).toMatchObject({ step: 'practise', mistake: { line: 'I go yesterday → I went yesterday' } });
    expect(rulesLetter({ ...facts, lines: [], recent: { classes: 0, minutes: 0, turns: 0 } }, [{ kind: 'book' }])).toMatchObject({ step: 'book', mistake: null, opening: expect.stringContaining('that is fine') });
  });

  test('what the AI wrote is kept only if it can be trusted', () => {
    expect(checkLetter(good, facts, steps)).toMatchObject({ noticed: good.noticed, mistake: { line: 'I go yesterday → I went yesterday', why: good.why }, step: 'practise' });
    expect(checkLetter({ ...good, mistake_line: 0, why: '' }, facts, steps)?.mistake).toBeNull();
    for (const bad of [{ mistake_line: 2 }, { mistake_line: 9 }, { mistake_line: -1 }, { mistake_line: 1.5 }, { why: '' }, { step: 'challenge' }, { step: 'fly' }, { dare: '' }, { noticed: 'x'.repeat(601) }, { noticed: 'Look at https://bad.example now' }, { dare: 'Go to www.bad.example today' }]) {
      expect(checkLetter({ ...good, ...bad }, facts, steps), JSON.stringify(bad)).toBeNull();
    }
    expect(checkLetter(null, facts, steps)).toBeNull();
  });
});

async function ended(notes: { words: string; mistakes: string }, daysAgo = 1) {
  const tutor = await createUser({ tutorStatus: 'approved', fullName: 'Tutor Secretname' });
  const me = await createUser({ fullName: 'Nguyen Hiddenname' });
  const absent = await createUser();
  const id = await createMeeting(tutor.id, meetingInput());
  for (const s of [me, absent]) await bookAndConfirm(s.id, id);
  await saveStudentNote(me.id, id, 'my private words');
  await saveTutorNotes(tutor.id, id, { ...notes, practise: '' });
  await sql(`update meetings set starts_at = now() - interval '45 minutes', status = 'live' where id = $1`, [id]);
  await sendChat(me.id, id, 'my chat words');
  await sql(`update meetings set starts_at = now() - make_interval(days => $2, mins => 45), ended_at = now() - make_interval(days => $2), status = 'ended' where id = $1`, [id, daysAgo]);
  await sql(`insert into attendance values ($1, $2, $3, now() - make_interval(days => $4, mins => 45), now() - make_interval(days => $4))`, [`PA_${id}`, id, me.id, daysAgo]);
  return { id, tutor, me, absent };
}
const notes = { words: 'menu = thực đơn', mistakes: 'I go yesterday -> I went yesterday' };
const lettersOf = (id: string) => sql('select body, by_ai from letters where user_id = $1', [id]);

describe('opening the letter', () => {
  // every test makes its own people, so clearing once is enough
  beforeAll(resetDb);
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('AI_GATEWAY_API_KEY', 'test');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    says();
  });

  test('only for a student who came to a class', async () => {
    const { me, absent, tutor, id } = await ended(notes);
    for (const p of [absent, tutor]) {
      expect(await letterBox(p.id)).toBeNull();
      await expect(openLetter(p.id)).rejects.toThrow('first class');
    }
    expect(await letterBox(me.id)).toEqual({ current: null, older: [], step: null });
    await sql(`update signups set status = 'removed' where meeting_id = $1 and user_id = $2`, [id, me.id]);
    expect(await letterBox(me.id)).toBeNull();
  });

  test('nothing is sent without a yes', async () => {
    const { me } = await ended(notes);
    await openLetter(me.id);
    expect(await letterBox(me.id)).toMatchObject({ current: { byAi: false, body: { opening: 'In the last 4 weeks you came to 1 class and spent 45 minutes there.' } }, step: { kind: 'practise', label: 'Practise 2 cards' } });
    const other = await ended(notes);
    await setLetterAi(other.me.id, false);
    await openLetter(other.me.id);
    expect(parse).not.toHaveBeenCalled();
  });

  test('with a yes the AI writes it once, also when two tabs open it together', async () => {
    const { me, id } = await ended(notes);
    await setLetterAi(me.id, true);
    await Promise.all([openLetter(me.id), openLetter(me.id)]);
    await openLetter(me.id);
    expect(parse).toHaveBeenCalledTimes(1);
    expect(await lettersOf(me.id)).toMatchObject([{ by_ai: true, body: { noticed: good.noticed, mistake: { line: 'I go yesterday → I went yesterday' } } }]);
    const sent = JSON.stringify(parse.mock.calls[0]);
    expect(sent).toContain('I went yesterday');
    for (const secret of ['Hiddenname', 'Secretname', me.email, me.id, id, 'my private words', 'my chat words']) expect(sent).not.toContain(secret);
  });

  test('Vercel gets its own key only, and only the named companies may answer, without training', async () => {
    const { me } = await ended(notes);
    await setLetterAi(me.id, true);
    await openLetter(me.id);
    expect(Anthropic).toHaveBeenCalledWith(expect.objectContaining({ baseURL: 'https://ai-gateway.vercel.sh', authToken: 'test', apiKey: null }));
    expect(parse.mock.calls[0][0].providerOptions).toEqual({ gateway: { only: ['baseten', 'togetherai', 'fireworks'], disallowPromptTraining: true } });
  });

  test('any trouble with the AI leaves our own letter', async () => {
    const trouble: (() => void)[] = [
      () => parse.mockRejectedValue(new Error('no credit')),
      () => says({}, 'refusal'),
      () => says({}, 'max_tokens'),
      () => says({ mistake_line: 7 }),
      () => parse.mockResolvedValue({ stop_reason: 'end_turn', usage: {}, parsed_output: null }),
    ];
    for (const set of trouble) {
      const { me } = await ended(notes);
      await setLetterAi(me.id, true);
      set();
      await openLetter(me.id);
      expect(await lettersOf(me.id)).toMatchObject([{ by_ai: false, body: { step: 'practise' } }]);
    }
    vi.stubEnv('AI_GATEWAY_API_KEY', '');
    parse.mockClear();
    const { me } = await ended(notes);
    await setLetterAi(me.id, true);
    await openLetter(me.id);
    expect(parse).not.toHaveBeenCalled();
    expect(await lettersOf(me.id)).toHaveLength(1);
  });

  test('the button follows what can be done now; last week’s letter becomes an old one', async () => {
    const { me, tutor, id } = await ended(notes);
    await openLetter(me.id);
    await sql('update signups set practised_at = now() where meeting_id = $1', [id]);
    expect((await letterBox(me.id))?.step?.kind).toBe('book');
    const next = await createMeeting(tutor.id, meetingInput({ startsAt: inHours(24) }));
    await bookAndConfirm(me.id, next);
    expect((await letterBox(me.id))?.step).toMatchObject({ kind: 'prepare', href: `/meetings/${next}` });
    expect(await letterBox(me.id, new Date(Date.now() + 7 * 24 * 3600_000))).toMatchObject({ current: null, older: [{ byAi: false }] });
  });

  test('a quiet month is counted as one', async () => {
    const { me } = await ended(notes, 40);
    await openLetter(me.id);
    expect((await letterBox(me.id))?.current?.body.opening).toContain('You have come to 1 class so far.');
  });
});
