import Link from 'next/link';
import { BottleSea } from '@/components/bottle';
import { Empty } from '@/components/empty';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { myMeetings } from '@/lib/memo';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function MyMeetings({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await signedIn();
  const { q = '' } = await searchParams;
  const meetings = await myMeetings(user.id, q);
  return (
    <>
      <h1>My classes</h1>
      <form className="row">
        <input type="search" name="q" defaultValue={q} aria-label="Search topics and notes" placeholder="Search topics and notes" className="w-60" />
        <SubmitButton>Search</SubmitButton>
      </form>
      {meetings.length === 0 ? (
        q ? (
          <Empty title="Nothing matches.">
            <Link href="/my-meetings">Show all</Link>
          </Empty>
        ) : (
          <BottleSea />
        )
      ) : (
        <ul>
          {meetings.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href={`/meetings/${m.id}`}>{m.topic}</Link>
              <Badge variant="secondary">{m.language}</Badge>
              <span className="text-muted-foreground text-sm">{formatVN(m.starts_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
