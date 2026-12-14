import Link from 'next/link';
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
        <Empty title={q ? 'Nothing matches.' : 'No classes here yet.'}>
          {q ? <Link href="/my-meetings">Show all</Link> : 'Classes you took part in appear here after they end.'}
        </Empty>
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
