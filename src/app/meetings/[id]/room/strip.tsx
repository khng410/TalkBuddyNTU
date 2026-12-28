'use client';
import { countHere, startLabel, timeLeft, turnoutNote } from '@/lib/room-clock';
import { usePresence } from './presence';
import { useNow } from './use-now';

/** For the tutor: how many of the booked are here, the time to the start or the end, and the poor-turnout warning. */
export function Strip({ studentIds, startsAt, minutes }: { studentIds: string[]; startsAt: string; minutes: number }) {
  const here = countHere(studentIds, usePresence());
  const now = useNow();
  const note = now === null ? null : turnoutNote(here, studentIds.length, (now - Date.parse(startsAt)) / 60_000);
  return (
    <div role="status" className="bg-card flex flex-wrap items-center gap-x-3 rounded-full border px-3 py-1 text-sm">
      <strong>{here} of {studentIds.length} here</strong>
      {now !== null && <span className="text-muted-foreground">{timeLeft(startsAt, minutes, now) ?? startLabel(startsAt, now)}</span>}
      {note && <span className="text-destructive font-semibold">{note}</span>}
    </div>
  );
}
