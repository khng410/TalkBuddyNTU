// shared with the browser, so nothing server-only here. The database (0041) holds the same numbers.
import { count } from './count';

/** Hosting and joining close this long before the start. */
export const HOST_HOURS = 12;
/** A seat from a request can be given up without a flag until this long before the start. */
export const FREE_HOURS = 6;
export const MOST_PEOPLE = 7;

export const hoursBefore = (at: string, hours: number) => new Date(Date.parse(at) - hours * 3_600_000);

/** "2 people. 1 more makes a class." */
export function shoalWords(people: number) {
  const now = people === 1 ? '1 person' : `${people} people`;
  if (people >= MOST_PEOPLE) return `${now}. This request is full.`;
  return people >= 3 ? `${now}. Enough for a class.` : `${now}. ${3 - people} more ${3 - people === 1 ? 'makes' : 'make'} a class.`;
}

export const joinWarning = `If a tutor hosts this, you are booked at once. You can give up the seat for free until ${count(FREE_HOURS, 'hour')} before the start. After that, or if you do not come, you get a flag.`;
