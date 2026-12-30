'use client';
import { useT } from '@/components/lang';
import { countHere, startLabel, timeLeft, turnoutNote } from '@/lib/room-clock';
import { usePresence } from './presence';
import { useNow } from './use-now';

/** For the tutor: how many of the booked are here, the time to the start or the end, and the poor-turnout warning. */
export function Strip({ studentIds, startsAt, minutes }: { studentIds: string[]; startsAt: string; minutes: number }) {
  const t = useT();
  const here = countHere(studentIds, usePresence());
  const now = useNow();
  const note = now === null ? null : turnoutNote(here, studentIds.length, (now - Date.parse(startsAt)) / 60_000, t);
  return (
    <div role="status" className="bg-card flex flex-wrap items-center gap-x-3 rounded-full border px-3 py-1 text-sm">
      <strong>{t(`${here} of ${studentIds.length} here`, `Có mặt ${here}/${studentIds.length}`)}</strong>
      {now !== null && <span className="text-muted-foreground">{timeLeft(startsAt, minutes, now, t) ?? startLabel(startsAt, now, t)}</span>}
      {note && <span className="text-destructive font-semibold">{note}</span>}
    </div>
  );
}
