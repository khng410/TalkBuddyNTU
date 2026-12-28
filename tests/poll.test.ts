import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { poll } from '@/lib/poll';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('starts at once and never asks again while an answer is on its way', async () => {
  let answer = () => {};
  const load = vi.fn(() => new Promise<void>((done) => (answer = done)));
  const stop = poll(load, 3000);
  await vi.advanceTimersByTimeAsync(20_000);
  expect(load).toHaveBeenCalledTimes(1);
  answer();
  await vi.advanceTimersByTimeAsync(2999);
  expect(load).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(load).toHaveBeenCalledTimes(2);
  stop();
});

test('carries on after a lost connection', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
  const stop = poll(load, 3000);
  await vi.advanceTimersByTimeAsync(3000);
  expect(load).toHaveBeenCalledTimes(2);
  stop();
});

test('stops, also when told while an answer is on its way', async () => {
  let answer = () => {};
  const load = vi.fn(() => new Promise<void>((done) => (answer = done)));
  poll(load, 3000)();
  answer();
  await vi.advanceTimersByTimeAsync(20_000);
  expect(load).toHaveBeenCalledTimes(1);
});
