import { expect, test } from 'vitest';
import { greetings } from '@/components/greetings';

const existing = ['Hello!', 'Xin chào!', 'こんにちは', '你好', 'Bonjour'];

test('there are 100 distinct greetings', () => {
  expect(greetings).toHaveLength(100);
  expect(new Set(greetings).size).toBe(100);
});

test('each greeting is non-empty, trimmed and short', () => {
  for (const g of greetings) {
    expect(g).not.toBe('');
    expect(g).toBe(g.trim());
    expect([...g].length).toBeLessThanOrEqual(12);
  }
});

test('none repeats one of the five bubbles that are always there', () => {
  for (const g of existing) expect(greetings).not.toContain(g);
});
