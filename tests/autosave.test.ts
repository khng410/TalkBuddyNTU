import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSaver, PAUSE, RETRY } from '@/lib/autosave';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** A server whose answers the test gives by hand. */
function setup() {
  const calls: { text: string; known: string[]; yes: (r?: { error?: string }) => void; no: () => void }[] = [];
  const status = vi.fn();
  const send = (text: string, known: string[]) =>
    new Promise<{ error?: string }>((yes, no) => calls.push({ text, known, yes: (r = {}) => yes(r), no: () => no(new Error('offline')) }));
  return { calls, status, saver: createSaver<string>('', send, status) };
}
const settle = () => vi.advanceTimersByTimeAsync(0);

test('it saves once typing stops, and nothing when nothing changed', async () => {
  const { calls, status, saver } = setup();
  await saver.save();
  saver.change('a');
  await vi.advanceTimersByTimeAsync(PAUSE - 1);
  saver.change('ab');
  await vi.advanceTimersByTimeAsync(PAUSE - 1);
  expect(calls).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(1);
  expect(calls.map((c) => c.text)).toEqual(['ab']);
  expect(saver.unsaved()).toBe(true);
  calls[0].yes();
  await settle();
  expect(saver.unsaved()).toBe(false);
  expect(status).toHaveBeenLastCalledWith({ text: 'Saved', problem: false });
});

test('words typed during a save go out after it, never beside it, and only then is it "Saved"', async () => {
  const { calls, status, saver } = setup();
  saver.change('one');
  const all = saver.save();
  saver.change('one two');
  void saver.save();
  expect(calls).toHaveLength(1);
  calls[0].yes();
  await settle();
  expect(status).not.toHaveBeenCalledWith({ text: 'Saved', problem: false });
  expect(calls.map((c) => c.text)).toEqual(['one', 'one two']);
  expect(calls[1].known).toEqual(['one']);
  calls[1].yes();
  await all;
  expect(status).toHaveBeenLastCalledWith({ text: 'Saved', problem: false });
});

test('a lost connection is tried again, and tells the server which text may have arrived', async () => {
  const { calls, status, saver } = setup();
  saver.change('one');
  void saver.save();
  calls[0].no();
  await settle();
  expect(status).toHaveBeenLastCalledWith({ text: 'Not saved yet. Trying again.', problem: true });
  await vi.advanceTimersByTimeAsync(RETRY);
  expect(calls[1]).toMatchObject({ text: 'one', known: ['', 'one'] });
  calls[1].yes();
  await settle();
  expect(saver.unsaved()).toBe(false);
});

test('a refusal is told and not repeated by itself', async () => {
  const { calls, status, saver } = setup();
  saver.change('one');
  void saver.save();
  calls[0].yes({ error: 'You are not in this class' });
  await vi.advanceTimersByTimeAsync(RETRY * 3);
  expect(calls).toHaveLength(1);
  expect(saver.unsaved()).toBe(true);
  expect(status).toHaveBeenLastCalledWith({ text: 'Not saved: You are not in this class', problem: true });
});
