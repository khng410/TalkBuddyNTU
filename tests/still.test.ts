import { afterEach, expect, test, vi } from 'vitest';
import { isStill } from '@/components/still';

afterEach(() => vi.unstubAllGlobals());

test.each([
  ['nothing chosen', null, false, false],
  ['ticked here', 'yes', false, true],
  ['asked for by the device', null, true, true],
  ['unticked here, but the device asks', 'no', true, true],
])('holds still: %s', (_, choice, device, still) => {
  vi.stubGlobal('localStorage', { getItem: () => choice });
  vi.stubGlobal('matchMedia', () => ({ matches: device }));
  expect(isStill()).toBe(still);
});
