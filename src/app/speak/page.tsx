import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { findTalk, LEVELS, TOPICS } from '@/lib/talks';
import { signedIn } from '@/lib/web';
import { Choose } from './choose';
import { Talk } from './talk';

export const metadata: Metadata = { title: 'Talk with Gió - TalkBuddyNTU' };

/** Speaking practice without a class. The address says which talk, so Back works and only that one reaches the browser. */
export default async function Speak({ searchParams }: { searchParams: Promise<{ topic?: string | string[]; level?: string | string[] }> }) {
  await signedIn('/speak');
  const { topic, level } = await searchParams;
  const talk = findTalk(topic, level);
  return (
    <div className="mx-auto max-w-2xl">
      <Link href={talk ? '/speak' : '/meetings'} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold">
        <ArrowLeft aria-hidden="true" className="size-4" /> {talk ? 'All topics' : 'Classes'}
      </Link>
      <h1>Talk with Gió</h1>
      {talk ? (
        <Talk key={`${topic} ${level}`} talk={talk} name={`${TOPICS.find((t) => t.id === topic)!.label}, ${level}`} />
      ) : (
        <Choose topics={TOPICS} levels={LEVELS} />
      )}
      <p className="text-muted-foreground text-sm">Only you can hear your recording. It stays on this device.</p>
    </div>
  );
}
