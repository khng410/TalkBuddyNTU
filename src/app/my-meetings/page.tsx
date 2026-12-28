import Link from 'next/link';
import { BottleSea } from '@/components/bottle';
import { Empty } from '@/components/empty';
import { GioLetter } from '@/components/gio-letter';
import { Pager } from '@/components/pager';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { letterBox } from '@/lib/letter';
import { myMeetings } from '@/lib/memo';
import { paged } from '@/lib/paging';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';

/** Vietnamese names end with the one people are called by. */
const givenName = (full: string) => full.trim().split(/\s+/).at(-1) ?? '';

export default async function MyMeetings({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const user = await signedIn();
  const { q = '', page: asked } = await searchParams;
  const [found, letters] = await Promise.all([myMeetings(user.id, q), letterBox(user.id)]);
  const { rows: meetings, page, pages } = paged(found, asked, 20);
  return (
    <>
      <h1>My classes</h1>
      {/* looking for a class: the letter would only push the answer down */}
      {letters && !q && page === 1 && <GioLetter key={letters.current?.week ?? 'sealed'} {...letters} name={givenName(user.fullName)} asked={user.letterAi !== null} />}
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
          <>
            <BottleSea />
            <p className="text-center">
              <Link href="/meetings" className="font-bold">Find a class</Link>
            </p>
          </>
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
      <Pager base={q ? `/my-meetings?q=${encodeURIComponent(q)}` : '/my-meetings'} page={page} pages={pages} />
    </>
  );
}
