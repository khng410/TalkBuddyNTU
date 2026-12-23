import { afterEach, expect, test, vi } from 'vitest';
import { isQuiet, quiet } from '@/components/beat';

afterEach(() => vi.unstubAllGlobals());

test('music stays off until every reason is over', () => {
  const sent = vi.fn();
  vi.stubGlobal('window', { dispatchEvent: sent });
  quiet('playback', true);
  quiet('recording', true); // speaking again while the last recording still plays
  expect(sent).toHaveBeenCalledTimes(2);
  quiet('playback', false);
  expect(isQuiet()).toBe(true);
  quiet('recording', false);
  expect(isQuiet()).toBe(false);
});
