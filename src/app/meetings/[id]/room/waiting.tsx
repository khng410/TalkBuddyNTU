'use client';
import { Gull } from '@/components/gull';
import { startLabel } from '@/lib/room-clock';
import { useParticipants } from '@livekit/components-react';
import { useEffect, useState } from 'react';

/** Over the stage until the tutor first appears; if they drop out later it stays gone, so the class is not covered. */
export function Waiting({ tutorId, startsAt }: { tutorId: string; startsAt: string }) {
  const here = useParticipants().some((p) => p.identity === tutorId);
  const [seen, setSeen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  // remembered while rendering: once the tutor has been seen the card never returns
  if (here && !seen) setSeen(true);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (seen || here) return null;
  return (
    <div role="status" className="bg-card absolute inset-x-0 top-3 z-10 mx-auto flex w-fit max-w-[90%] items-center gap-3 rounded-2xl border px-4 py-2 shadow-md">
      <Gull pose="wait" className="size-10 shrink-0" />
      <div>
        <p className="m-0 font-bold">Your tutor hasn&rsquo;t arrived yet</p>
        {now !== null && <p className="text-muted-foreground m-0 text-sm">{startLabel(startsAt, now)}</p>}
      </div>
    </div>
  );
}
