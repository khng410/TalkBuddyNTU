import Link from 'next/link';
import { BottleSea } from '@/components/bottle';
import { Empty } from '@/components/empty';
import { GioLetter } from '@/components/gio-letter';
import { Pager } from '@/components/pager';
import { SeaChart } from '@/components/sea-chart';
import { SubmitButton } from '@/components/submit';
import { WordReef } from '@/components/word-reef';
import { Badge } from '@/components/ui/badge';
import { letterBox } from '@/lib/letter';
import { myMeetings } from '@/lib/memo';
import { classesFor } from '@/lib/meetings';
import { paged } from '@/lib/paging';
import { place, samePlace, seaChart } from '@/lib/sea-chart';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { reefFor } from '@/lib/word-memory';
import { ListStart } from './list-start';

/** An address can repeat a word (?q=a&q=b), and then it comes as a list. */
const word = (value?: string | string[]) => (typeof value === 'string' ? value : '');

export default async function MyMeetings({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await signedIn();
  const params = await searchParams;
  const q = word(params.q);
  const [all, letters, planned, reef] = await Promise.all([
    myMeetings(user.id, q),
    letterBox(user.id),
    // the chart and the reef are extras: without them the list still opens
    q ? null : classesFor(user.id).catch((e) => (console.error('sea chart', e), null)),
    q ? null : reefFor(user.id).catch((e) => (console.error('word reef', e), null)),
  ]);
  const been = all.filter((m) => m.tutor_id !== user.id);
  // an island was tapped: only the classes this student came to there
  const spot = q ? null : place({ language: word(params.language), level: word(params.level) });
  const { rows: meetings, page, pages } = paged(spot ? been.filter((m) => samePlace(place(m), spot)) : all, word(params.page), 20);
  const chart = planned && seaChart(been, planned.booked, planned.open);
  const open = spot && chart?.coasts.find((c) => c.language === spot.language)?.cells.find((c) => c.level === spot.level)?.open;
  const filters = new URLSearchParams(q ? { q } : spot ?? {}).toString();
  return (
    <>
      <h1>My classes</h1>
      {!q && page === 1 && (letters || reef || chart) && (
        <p className="m-0 flex flex-wrap gap-x-6">
          <a href="#classes" className="inline-flex min-h-11 items-center">Go to your classes</a>
          <Link href="/progress" className="inline-flex min-h-11 items-center">See your progress</Link>
        </p>
      )}
      {/* looking for a class: the letter would only push the answer down */}
      {letters && !q && page === 1 && <GioLetter key={letters.current?.week ?? 'sealed'} {...letters} name={user.fullName || 'friend'} asked={user.letterAi !== null} />}
      {reef && page === 1 && <WordReef {...reef} />}
      {chart && page === 1 && <SeaChart {...chart} here={spot} />}
      <form className="row">
        <input type="search" name="q" defaultValue={q} aria-label="Search topics and notes" placeholder="Search topics and notes" className="w-60" />
        <SubmitButton>Search</SubmitButton>
      </form>
      <ListStart place={spot ? `${spot.language} ${spot.level}` : ''}>
        {spot && (
          <div className="mt-6 mb-3 flex flex-wrap items-center gap-x-5">
            <h2 className="m-0 py-2">Your {spot.language} {spot.level} classes</h2>
            <Link href="/my-meetings#classes" className="py-3">Show all</Link>
            {open && <Link href={open.href} className="py-3">{open.count === 1 ? '1 open class' : `${open.count} open classes`} at this level</Link>}
          </div>
        )}
        {meetings.length === 0 ? (
          q || spot ? (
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
      </ListStart>
      <Pager base={filters ? `/my-meetings?${filters}` : '/my-meetings'} page={page} pages={pages} />
    </>
  );
}
