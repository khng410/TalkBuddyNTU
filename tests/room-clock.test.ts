import { expect, test } from 'vitest';
import { countHere, roomOpensAt, startLabel, turnoutNote } from '@/lib/room-clock';

const start = '2026-12-20T12:00:00Z';
const at = (min: number) => Date.parse(start) + min * 60_000;

test('the room opens 10 minutes before the start', () => {
  expect(roomOpensAt(start)).toBe(Date.parse('2026-12-20T11:50:00Z'));
});

test('the start label counts down, then up', () => {
  expect(startLabel(start, at(-12))).toBe('Starts in 12 min');
  expect(startLabel(start, at(-0.5))).toBe('Starting now');
  expect(startLabel(start, at(3))).toBe('Started 3 min ago');
});

test('a person counts once, and only if booked', () => {
  expect(countHere(['a', 'b', 'c'], ['a', 'a', 'x'])).toBe(1);
  expect(countHere([], ['a'])).toBe(0);
});

test('the turnout note shows only from minute 15 to 30 with under 70% here', () => {
  expect(turnoutNote(2, 5, 16)).toBe('Fewer than 70% are here. You may be able to cancel for poor turnout on the class page.');
  expect(turnoutNote(4, 5, 16)).toBeNull();
  expect(turnoutNote(0, 0, 16)).toBeNull();
  expect(turnoutNote(2, 5, 10)).toBeNull();
  expect(turnoutNote(2, 5, 31)).toBeNull();
});
