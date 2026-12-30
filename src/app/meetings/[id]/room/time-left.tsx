'use client';
import { useT } from '@/components/lang';
import { timeLeft } from '@/lib/room-clock';
import { Clock } from 'lucide-react';
import { useNow } from './use-now';

/** For the student: how long the class still runs. Not a live region, or it would be read out every minute. */
export function TimeLeft({ startsAt, minutes }: { startsAt: string; minutes: number }) {
  const t = useT();
  const now = useNow();
  const left = now === null ? null : timeLeft(startsAt, minutes, now, t);
  if (!left) return null;
  return (
    <p className="in-class bg-card m-0 flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold tabular-nums">
      <Clock aria-hidden="true" className="text-primary size-4" /> {left}
    </p>
  );
}
