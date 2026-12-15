import { CalendarDays, Clock, UserRound, Users } from 'lucide-react';
import { formatVN } from '@/lib/time';

/** When, how long, who and how many, the same way on every screen. */
export function ClassFacts({ startsAt, minutes, tutor, seats }: { startsAt?: string; minutes: number; tutor?: React.ReactNode; seats?: string }) {
  return (
    <div className="text-muted-foreground grid gap-1 text-sm [&>span]:flex [&>span]:items-center [&>span]:gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
      <span><CalendarDays aria-hidden="true" />{startsAt ? formatVN(startsAt) : 'Pick a date and time'}</span>
      <span><Clock aria-hidden="true" />{minutes} minutes</span>
      {tutor && <span><UserRound aria-hidden="true" />{tutor}</span>}
      {seats && <span><Users aria-hidden="true" />{seats}</span>}
    </div>
  );
}
