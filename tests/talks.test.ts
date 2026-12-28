import { describe, expect, test } from 'vitest';
import { findTalk, LEVELS, TALKS, TOPICS, type Level } from '@/lib/talks';

const words = (text: string) => text.split(/\s+/).length;
const LENGTH: Record<Level, [number, number]> = { A1: [8, 30], A2: [15, 45], B1: [25, 65], B2: [35, 85], C1: [45, 105], C2: [50, 120] };
const written = Object.keys(TALKS) as Level[];

describe('what Gió asks', () => {
  test('there are 8 topics, and B1 is written', () => {
    expect(TOPICS).toHaveLength(8);
    expect(written).toContain('B1');
  });
  test.each(written)('%s has every topic, each complete', (level) => {
    const talks = TALKS[level]!;
    expect(Object.keys(talks).sort()).toEqual(TOPICS.map((t) => t.id).sort());
    for (const [topic, talk] of Object.entries(talks)) {
      expect(talk.questions, topic).toHaveLength(4);
      expect(new Set(talk.phrases).size, topic).toBe(2);
      for (const q of talk.questions) {
        expect(new Set(q.starters).size, q.question).toBe(2);
        for (const text of [q.question, q.sample, ...q.starters, ...talk.phrases]) expect(text.trim(), topic).not.toBe('');
        const [min, max] = LENGTH[level];
        expect(words(q.sample), q.question).toBeGreaterThanOrEqual(min);
        expect(words(q.sample), q.question).toBeLessThanOrEqual(max);
      }
    }
  });
  test('no question comes twice', () => {
    const all = written.flatMap((l) => Object.values(TALKS[l]!).flatMap((t) => t.questions.map((q) => q.question.toLowerCase())));
    expect(all.filter((q, i) => all.indexOf(q) !== i)).toEqual([]);
  });
});

describe('finding a talk', () => {
  test('a topic at a level that is switched on', () => {
    expect(findTalk('travel', 'B1')?.questions).toHaveLength(4);
  });
  test.each([['x', 'B1'], ['travel', 'Z9'], [['travel', 'x'], 'B1'], ['travel', ['B1']], [undefined, undefined], ['constructor', 'B1'], ['travel', 'constructor']])('%j at %j is refused', (topic, level) => {
    expect(findTalk(topic, level)).toBeNull();
  });
  test('a level that is written but not switched on is refused', () => {
    const off = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as Level[]).filter((l) => !LEVELS.includes(l));
    for (const level of off) expect(findTalk('travel', level), level).toBeNull();
    for (const level of LEVELS) expect(findTalk('travel', level), level).not.toBeNull();
  });
});
