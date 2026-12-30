'use client';
import { Gull } from '@/components/gull';
import { startLabel } from '@/lib/room-clock';
import { useConnectionState, useParticipants } from '@livekit/components-react';
import { ConnectionState } from 'livekit-client';
import { useEffect, useState } from 'react';
import { useT } from '@/components/lang';

/** Over the stage until the tutor first appears, and again when they have been away for 10 seconds. `live`: they were here before this page was opened. */
export function Waiting({ tutorId, startsAt, live }: { tutorId: string; startsAt: string; live: boolean }) {
  const here = useParticipants().some((p) => p.identity === tutorId);
  const [seen, setSeen] = useState(live);
  const [away, setAway] = useState(false);
  const t = useT();
  const connected = useConnectionState() === ConnectionState.Connected;
  const [now, setNow] = useState<number | null>(null);
  // remembered while rendering: once the tutor has been seen, they can only be away
  if (here && !seen) setSeen(true);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  // while this student reconnects everyone seems gone; a tutor changing devices is back within seconds
  const gone = seen && !here && connected;
  useEffect(() => {
    if (!gone) return;
    const timer = setTimeout(() => setAway(true), 10_000);
    return () => {
      clearTimeout(timer);
      setAway(false);
    };
  }, [gone]);
  if (here || (seen && !away)) return null;
  return (
    <div role="status" className="bg-card absolute inset-x-0 top-3 z-10 mx-auto flex w-fit max-w-[90%] items-center gap-3 rounded-2xl border px-4 py-2 shadow-md">
      <Gull pose="wait" className="size-10 shrink-0" />
      <div>
        <p className="m-0 font-bold">{away ? t('Your tutor is away', 'Trợ giảng đang vắng mặt') : t('Your tutor hasn’t arrived yet', 'Trợ giảng chưa đến')}</p>
        {away ? <p className="text-muted-foreground m-0 text-sm">{t('Please wait; they may come back.', 'Bạn chờ một chút nhé, trợ giảng có thể quay lại.')}</p> : now !== null && <p className="text-muted-foreground m-0 text-sm">{startLabel(startsAt, now, t)}</p>}
      </div>
    </div>
  );
}
