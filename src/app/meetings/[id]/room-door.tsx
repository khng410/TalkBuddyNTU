'use client';
import { useT } from '@/components/lang';
import { Button } from '@/components/ui/button';
import { roomOpensAt } from '@/lib/room-clock';
import { formatVN } from '@/lib/time';
import { Video } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { flushNotes, unsavedNotes } from './room/notes';
import { useNow } from './room/use-now';

const look = 'bg-cta text-cta-foreground hover:bg-cta/85 h-11 rounded-full px-6 font-bold';

/** "Enter the room" from 10 minutes before the start; before that it says when. */
export function RoomDoor({ meetingId, startsAt, serverNow }: { meetingId: string; startsAt: string; serverNow: number }) {
  const t = useT();
  // the first render uses the server's clock, so a wrong clock on this computer cannot make the page jump
  const now = useNow() ?? serverNow;
  const router = useRouter();
  const [warned, setWarned] = useState(false);
  // the notes box keeps trying, so the warning goes once its words are saved after all
  useEffect(() => {
    if (!warned) return;
    const timer = setInterval(() => {
      if (!unsavedNotes()) setWarned(false);
    }, 500);
    return () => clearInterval(timer);
  }, [warned]);
  const room = `/meetings/${meetingId}/room`;
  const opens = roomOpensAt(startsAt);
  if (now < opens) {
    return (
      <p className="m-0 flex items-center gap-2 font-bold">
        <Video aria-hidden="true" className="text-primary" /> {t(`Room opens ${formatVN(new Date(opens))}`, `Phòng mở lúc ${formatVN(new Date(opens), 'vi')}`)}
      </p>
    );
  }
  return (
    <>
    {warned && <p role="alert" className="error m-0 w-full">{t('Your notes are not saved. Copy them first, or tap again to enter without them.', 'Ghi chú của bạn chưa được lưu. Hãy sao chép trước, hoặc chạm lần nữa để vào mà không lưu.')}</p>}
    <Button asChild className={look}>
      <Link
        href={room}
        onNavigate={(e) => {
          if (!unsavedNotes()) return;
          // the room must find the words typed a moment ago, or its own box would start from older ones
          e.preventDefault();
          // every tap tries to save; someone already warned goes in all the same
          void flushNotes().then((saved) => (saved || warned ? router.push(room) : setWarned(true)));
        }}
      >
        <Video /> Enter the room
      </Link>
    </Button>
    </>
  );
}
