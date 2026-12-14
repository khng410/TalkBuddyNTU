import { expect, test } from 'vitest';
import { asPhase, seaPhase } from '../src/lib/sea';

const at = (vn: string) => new Date(`2026-12-14T${vn}:00+07:00`);

test('the sea follows the clock in Nha Trang', () => {
  const cases = [['04:59', 'night'], ['05:00', 'dawn'], ['07:59', 'dawn'], ['08:00', 'day'], ['16:59', 'day'], ['17:00', 'sunset'], ['18:59', 'sunset'], ['19:00', 'night']] as const;
  for (const [time, phase] of cases) expect(seaPhase(at(time)), time).toBe(phase);
  // the same instant written for another time zone
  expect(seaPhase(new Date('2026-12-14T10:30:00Z'))).toBe('sunset');
});

test('only the four known names can be asked for', () => {
  expect(asPhase('sunset')).toBe('sunset');
  expect(asPhase('storm')).toBeNull();
  expect(asPhase(null)).toBeNull();
});
