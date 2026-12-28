const MINUTE = 60_000;

/** When the room opens: 10 minutes before the start. */
export const roomOpensAt = (startsAt: string) => Date.parse(startsAt) - 10 * MINUTE;

export function startLabel(startsAt: string, now: number): string {
  const min = Math.round((now - Date.parse(startsAt)) / MINUTE);
  if (min < 0) return `Starts in ${-min} min`;
  return min === 0 ? 'Starting now' : `Started ${min} min ago`;
}

/** How many of the booked people are in the room; a second tab or a reconnect counts once. */
export const countHere = (bookedIds: string[], hereIds: string[]) => {
  const here = new Set(hereIds);
  return bookedIds.filter((id) => here.has(id)).length;
};

/** Same 70% rule and minute 15 to 30 window as the poor-turnout cancel (src/lib/cancel.ts); information only. */
export const turnoutNote = (here: number, booked: number, minutesIn: number) =>
  booked > 0 && minutesIn >= 15 && minutesIn <= 30 && here < 0.7 * booked
    ? 'Fewer than 70% are here. You may be able to cancel for poor turnout on the class page.'
    : null;

/** Until the planned end; nothing before the start. */
export function timeLeft(startsAt: string, lengthMin: number, now: number): string | null {
  const start = Date.parse(startsAt);
  if (now < start) return null;
  const left = Math.ceil((start + lengthMin * MINUTE - now) / MINUTE);
  return left > 0 ? `${left} min left` : 'Time is up';
}

export function turnLength(turnAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(turnAt)) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
