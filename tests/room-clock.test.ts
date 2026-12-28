import { expect, test } from 'vitest';
import { countHere, nearestClass, roomOpensAt, startLabel, timeLeft, turnLength, turnoutNote } from '@/lib/room-clock';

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

test('the time left shows from the start until the planned end', () => {
  expect(timeLeft(start, 45, at(-1))).toBeNull();
  expect(timeLeft(start, 45, at(0))).toBe('45 min left');
  expect(timeLeft(start, 45, at(44.5))).toBe('1 min left');
  expect(timeLeft(start, 45, at(45))).toBe('Time is up');
});

test('the length of a turn is minutes and seconds, never below zero', () => {
  expect(turnLength(start, at(1.25))).toBe('1:15');
  expect(turnLength(start, at(-1))).toBe('0:00');
});

test('the nearest class: the soonest not over, or a late one while no other room is open', () => {
  const one = (id: string, from: number, status = 'scheduled') => ({ id, starts_at: new Date(at(from)).toISOString(), length_min: 45, status });
  const pick = (list: ReturnType<typeof one>[], min: number) => nearestClass(list, at(min))?.id;
  expect(pick([one('a', 0), one('b', 120)], -60)).toBe('a');
  expect(pick([one('never ran', 0), one('b', 120)], 50)).toBe('b');
  expect(pick([one('late', 0, 'live'), one('b', 120)], 50)).toBe('late');
  expect(pick([one('late', 0, 'live'), one('b', 55)], 50)).toBe('b');
  expect(pick([one('never ran', 0)], 50)).toBeUndefined();
});
