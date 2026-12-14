import { expect, test } from 'vitest';
import { animalFor, asPhase, drawnLook, pointsShort, seaPhase, seatsLeft } from '../src/lib/sea';

// a device far from Vietnam: a rule that read the local clock would fail here on any machine
process.env.TZ = 'America/New_York';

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

test('seats left is never negative', () => {
  expect(seatsLeft(5, 3)).toBe('2 of 5 left');
  expect(seatsLeft(5, 5)).toBe('Full');
  expect(seatsLeft(5, 6)).toBe('Full');
});

test('each language has its own animal, however it is typed', () => {
  expect(animalFor(' english ')).toBe('dolphin');
  expect(animalFor('Japanese')).toBe('fish');
  expect(animalFor('Chinese')).toBe('turtle');
  expect(animalFor('Korean')).toBe('crab');
  expect(animalFor('French')).toBe('octopus');
  expect(animalFor('Swahili')).toBe('whale');
  expect(animalFor('constructor')).toBe('whale');
});

test('known emoji get our drawings, others stay as they are', () => {
  expect(drawnLook('🐬')).toBe('dolphin');
  expect(drawnLook('🐢')).toBe('turtle');
  expect(drawnLook('🌊')).toBe('wave');
  expect(drawnLook('⭐')).toBe('star');
  expect(drawnLook('🎟️')).toBe('ticket');
  expect(drawnLook('🦄')).toBeNull();
});

test('how many more points an item needs', () => {
  expect(pointsShort(120, 90)).toBe(30);
  expect(pointsShort(40, 90)).toBe(0);
});
