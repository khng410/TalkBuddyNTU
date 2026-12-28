import { describe, expect, test } from 'vitest';
import { CARDS, prepFor } from '@/lib/cards';

const of = (over = {}) => ({ id: '3f0c1d52-8a4e-4c61-9b7e-2d5a90f1c3e8', language: 'English', level: 'A2', questions: [] as string[], ...over });

describe('questions to prepare', () => {
  test('without the tutor\'s own there are 3 different ready ones for the level, the same each time', () => {
    const cards = prepFor(of());
    expect(new Set(cards.map((c) => c.question)).size).toBe(3);
    for (const c of cards) expect(CARDS.A2).toContainEqual(c);
    expect(prepFor(of())).toEqual(cards);
  });

  test('classes differ, and every class gets 3 at every level', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      const id = `${i.toString(16).padStart(8, '0')}-8a4e-4c61-9b7e-2d5a90f1c3e8`;
      for (const level of [...Object.keys(CARDS), 'Beginner']) expect(new Set(prepFor(of({ id, level })).map((c) => c.question)).size).toBe(3);
      seen.add(JSON.stringify(prepFor(of({ id }))));
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  test('the tutor\'s own replace them, in any language; a ready question keeps its starters', () => {
    const questions = ['Bạn thích món gì?', CARDS.B1[0].question];
    expect(prepFor(of({ language: 'Vietnamese', questions }))).toEqual([{ question: questions[0], starters: [] }, CARDS.B1[0]]);
  });

  test('another language has no ready ones', () => {
    expect(prepFor(of({ language: 'Japanese' }))).toEqual([]);
  });
});
