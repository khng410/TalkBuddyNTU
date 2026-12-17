'use client';
import { countHere, startLabel, turnoutNote } from '@/lib/room-clock';
import { useEffect, useState } from 'react';
import { usePresence } from './presence';

/** For the tutor: how many of the booked are here, the time to or from the start, and the poor-turnout warning. */
export function Strip({ studentIds, startsAt }: { studentIds: string[]; startsAt: string }) {
  const here = countHere(studentIds, usePresence());
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const note = now === null ? null : turnoutNote(here, studentIds.length, (now - Date.parse(startsAt)) / 60_000);
  return (
    <div role="status" className="bg-card flex flex-wrap items-center gap-x-3 rounded-full border px-3 py-1 text-sm">
      <strong>{here} of {studentIds.length} here</strong>
      {now !== null && <span className="text-muted-foreground">{startLabel(startsAt, now)}</span>}
      {note && <span className="text-destructive font-semibold">{note}</span>}
    </div>
  );
}
