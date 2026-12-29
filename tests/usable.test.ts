import { expect, test } from 'vitest';
import { isUsable } from '@/lib/usable';

test('an account is usable unless it is switched off or a block is still running', () => {
  const at = (ms: number) => new Date(Date.now() + ms).toISOString();
  expect(isUsable({ is_active: true, blocked_until: null })).toBe(true);
  expect(isUsable({ is_active: true, blocked_until: at(-1000) })).toBe(true);
  expect(isUsable({ is_active: true, blocked_until: at(60_000) })).toBe(false);
  expect(isUsable({ is_active: false, blocked_until: null })).toBe(false);
});
