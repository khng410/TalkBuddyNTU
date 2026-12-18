import { expect, test } from 'vitest';
import { greetings } from '@/components/greetings';

test('there are 105 distinct greetings', () => {
  expect(greetings).toHaveLength(105);
  expect(new Set(greetings).size).toBe(105);
});

test('each greeting is non-empty, trimmed and short', () => {
  for (const g of greetings) {
    expect(g).not.toBe('');
    expect(g).toBe(g.trim());
    expect([...g].length).toBeLessThanOrEqual(12);
  }
});
