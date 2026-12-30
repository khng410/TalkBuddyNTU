'use client';
import { useT } from '@/components/lang';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { roomOpensAt } from '@/lib/room-clock';
import { useNow } from './[id]/room/use-now';

/** Coral until the room of the tutor's next class opens: entering it then comes first, also on a page left open. */
export function HostButton({ nextStartsAt, serverNow }: { nextStartsAt?: string; serverNow: number }) {
  const t = useT();
  const now = useNow() ?? serverNow;
  const quiet = !!nextStartsAt && now >= roomOpensAt(nextStartsAt);
  return (
    <Button asChild variant={quiet ? 'outline' : 'default'} className={`h-11 rounded-full px-5 font-bold ${quiet ? '' : 'bg-cta text-cta-foreground hover:bg-cta/85'}`}>
      <Link href="/meetings/new">
        <Plus /> {t('Host a new class', 'Mở lớp mới')}
      </Link>
    </Button>
  );
}
