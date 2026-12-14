import { describe, expect, test } from 'vitest';
import { settle, type Interval } from '@/lib/settle';

const min = (m: number) => m * 60_000;
const START = 1_800_000_000_000;
const span = (from: number, to: number | null): Interval => ({ joinedAt: START + min(from), leftAt: to === null ? null : START + min(to) });
const three = (intervals: Interval[]) => ({ a: intervals, b: intervals, c: intervals });
const run = (tutor: Interval[], students: Record<string, Interval[]>, endedAt = 100) =>
  settle({ startsAt: START, endedAt: START + min(endedAt), tutor, students });

describe('settle', () => {
  test('tutor 30:00 with 3 students counts; 29:59 does not', () => {
    expect(run([span(0, 30)], three([span(0, 30)]))).toEqual({ counts: true, tutorMinutes: 30, qualified: ['a', 'b', 'c'] });
    const short = 30 - 1 / 60;
    expect(run([span(0, short)], three([span(0, short)])).counts).toBe(false);
  });

  test('only 2 students at 75% does not count', () => {
    const r = run([span(0, 40)], { a: [span(0, 40)], b: [span(0, 40)], c: [span(0, 10)] });
    expect(r).toMatchObject({ counts: false, qualified: ['a', 'b'] });
  });

  test('exactly 75% qualifies, one second less does not', () => {
    const r = run([span(0, 40)], { exact: [span(10, 40)], short: [span(10 + 1 / 60, 40)] });
    expect(r.qualified).toEqual(['exact']);
  });

  test('two devices overlapping are counted once', () => {
    const r = run([span(0, 40), span(0, 40)], { a: [span(0, 20), span(0, 20)] });
    expect(r).toMatchObject({ tutorMinutes: 40, qualified: [] });
  });

  test('time without the tutor is ignored', () => {
    const r = run([span(0, 15), span(25, 40)], { a: [span(14, 40)], b: [span(0, 24)] });
    expect(r).toMatchObject({ tutorMinutes: 30, qualified: [] });
  });

  test('time before the scheduled start is ignored', () => {
    expect(run([span(-10, 29)], three([span(-10, 29)])).counts).toBe(false);
  });

  test('time past 60 minutes is ignored', () => {
    const r = run([span(0, 90)], { a: [span(45, 90)] });
    expect(r).toMatchObject({ tutorMinutes: 60, qualified: [] });
  });

  test('missing leave ends at endedAt', () => {
    expect(run([span(0, null)], three([span(0, null)]), 35)).toMatchObject({ counts: true, tutorMinutes: 35 });
  });

  test('a tutor who never joined counts nothing', () => {
    expect(run([], three([span(0, 40)]))).toEqual({ counts: false, tutorMinutes: 0, qualified: [] });
  });
});
