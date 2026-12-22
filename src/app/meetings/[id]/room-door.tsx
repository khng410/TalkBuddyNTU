'use client';
import { Button } from '@/components/ui/button';
import { roomOpensAt } from '@/lib/room-clock';
import { formatVN } from '@/lib/time';
import { Video } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const look = 'bg-cta text-cta-foreground hover:bg-cta/85 h-10 rounded-full px-6 font-bold';

/** "Enter the room" from 10 minutes before the start; before that it says when. */
export function RoomDoor({ meetingId, startsAt, serverNow }: { meetingId: string; startsAt: string; serverNow: number }) {
  // the first render uses the server's clock, so a wrong clock on this computer cannot make the page jump
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const opens = roomOpensAt(startsAt);
  if (now < opens) {
    return (
      <p className="m-0 flex items-center gap-2 font-bold">
        <Video aria-hidden="true" className="text-primary" /> Room opens {formatVN(new Date(opens))}
      </p>
    );
  }
  return (
    <Button asChild className={look}>
      <Link href={`/meetings/${meetingId}/room`}>
        <Video /> Enter the room
      </Link>
    </Button>
  );
}
