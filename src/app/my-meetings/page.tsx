import Link from 'next/link';
import { myMeetings } from '@/lib/memo';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

export default async function MyMeetings({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await signedIn();
  const { q = '' } = await searchParams;
  const meetings = await myMeetings(user.id, q);
  return (
    <>
      <h1>My meetings</h1>
      <form className="row">
        <input type="search" name="q" defaultValue={q} aria-label="Search topics and notes" placeholder="Search topics and notes" />
        <button>Search</button>
      </form>
      {meetings.length === 0 ? (
        <p>{q ? 'Nothing matches.' : 'Classes you took part in appear here after they end.'}</p>
      ) : (
        <ul>
          {meetings.map((m) => (
            <li key={m.id}><Link href={`/meetings/${m.id}`}>{m.topic}</Link> ({m.language}), {formatVN(m.starts_at)}</li>
          ))}
        </ul>
      )}
    </>
  );
}
