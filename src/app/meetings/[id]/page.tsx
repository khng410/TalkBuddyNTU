import { SeaAnimal } from '@/components/animals';
import { Booked } from '@/components/booked';
import { ClassFacts } from '@/components/class-facts';
import { Fold } from '@/components/fold';
import { ErrorBanner, SuccessBanner } from '@/components/error-banner';
import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadProfile } from '@/lib/auth';
import { turnout } from '@/lib/cancel';
import { getMeeting, listSignups, seatsTaken } from '@/lib/meetings';
import { animalFor, seatsLeft } from '@/lib/sea';
import { listBlocked } from '@/lib/safety';
import { looksFor } from '@/lib/shop';
import { FREE_HOURS, hoursBefore } from '@/lib/request-rules';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { Name } from '../../name';
import { ClassBuilder } from '../class-builder';
import { adminCancel, blockStudent, cancel, cancelTurnout, confirm, join, leave, remove, restore, save } from './actions';
import { Countdown } from './countdown';
import { GetReady } from './get-ready';
import { Logbook } from './logbook';
import { Memo } from './memo';
import { RoomDoor } from './room-door';
import { Safety } from './safety';
import { Share } from './share';

const Blocked = ({ name }: { name: string }) => (
  <SuccessBanner>
    {name} is now blocked from your classes. You can unblock them on the <Link href="/tutor/apply">Tutoring page</Link>.
  </SuccessBanner>
);

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; blocked?: string; booked?: string }> }) {
  const { id } = await params;
  const user = await signedIn(`/meetings/${id}`);
  const { error, blocked, booked } = await searchParams;
  const meeting = await getMeeting(id);
  if (!meeting) notFound();
  if (meeting.status === 'ended') {
    const gone = blocked && meeting.tutor_id === user.id ? (await listBlocked(user.id)).find((b) => b.id === blocked) : undefined;
    return (
      <>
        <ErrorBanner error={error} />
        {gone && <Blocked name={gone.name} />}
        <Logbook meeting={meeting} user={user} />
      </>
    );
  }
  const signups = await listSignups(id);
  const joined = signups.filter((s) => s.status === 'joined');
  const mine = signups.find((s) => s.user_id === user.id);
  const hosting = meeting.tutor_id === user.id;
  const held = mine?.status === 'held' && Date.parse(mine.hold_expires_at!) > new Date().getTime();
  const open = meeting.status === 'scheduled' || meeting.status === 'live';
  const poor = hosting && open ? await turnout(id) : null;
  const fromRequest = mine?.status === 'joined' && mine.from_request;
  const freeUntil = hoursBefore(meeting.starts_at, FREE_HOURS);
  const late = fromRequest && new Date().getTime() > freeUntil.getTime();
  const removed = signups.filter((s) => s.status === 'removed');
  // the name comes from the block list, never from the address bar
  const justBlocked = hosting && blocked ? (await listBlocked(user.id)).find((b) => b.id === blocked) : undefined;
  const looks = await looksFor([meeting.tutor_id, ...joined.map((s) => s.user_id)]);

  const isOpenToMe = open && (hosting || mine?.status === 'joined');
  const block = (studentId: string, name: string) => (
    <form action={blockStudent.bind(null, id, studentId)}>
      <SubmitButton look="danger" confirm={`Block ${name} from all your classes?`}>Block</SubmitButton>
    </form>
  );

  return (
    <>
      <ErrorBanner error={error} />
      {/* the address bar only asks: the card needs a real seat */}
      {booked && open && mine?.status === 'joined' && <Booked />}
      {justBlocked && <Blocked name={justBlocked.name} />}

      <Section className="border-t-primary border-t-4">
        <SeaAnimal kind={animalFor(meeting.language)} className="float-right ml-2 size-16" />
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{meeting.language}</Badge>
          <Badge variant="outline">{meeting.level}</Badge>
          {meeting.status === 'live' && <Badge className="bg-cta text-cta-foreground animate-pulse">Live now</Badge>}
        </div>
        <h1 className="mt-3">{meeting.topic}</h1>
        {meeting.about && <p className="whitespace-pre-line wrap-break-word">{meeting.about}</p>}
        {meeting.status === 'cancelled' && <ErrorBanner error={`Cancelled: ${meeting.cancel_reason}`} />}
        <ClassFacts
          startsAt={meeting.starts_at}
          minutes={meeting.length_min}
          tutor={<Name name={(await loadProfile(meeting.tutor_id)).fullName} look={looks[meeting.tutor_id]} />}
          seats={seatsLeft(meeting.seats, await seatsTaken(id))}
        />

        {held && (
          <p>
            Your seat is held for <Countdown until={mine!.hold_expires_at!} />.
          </p>
        )}
        {!hosting && open && mine?.status === 'joined' && <p className="text-primary font-semibold">You are booked.</p>}
        {!hosting && open && fromRequest && (
          <p className="text-sm">{late ? 'You asked for this class. If you do not come, you get a flag.' : `You asked for this class. You can give up your seat for free until ${formatVN(freeUntil)}. After that, or if you do not come, you get a flag.`}</p>
        )}
        {hosting && open && meeting.requested && <p className="text-sm">Requested by students, so the topic, language, level and time are fixed.</p>}
        {mine?.status === 'removed' && <p className="error">You were removed from this class.</p>}

        <div className="row mt-4">
          {isOpenToMe && <RoomDoor meetingId={id} startsAt={meeting.starts_at} serverNow={new Date().getTime()} />}
          {!hosting && open && (!mine || (mine.status === 'held' && !held)) && (
            <form action={join.bind(null, id)}>
              <SubmitButton look="cta">Book a seat</SubmitButton>
            </form>
          )}
          {held && (
            <>
              <form action={confirm.bind(null, id)}>
                <SubmitButton look="cta">Confirm booking</SubmitButton>
              </form>
              <form action={leave.bind(null, id)}>
                <SubmitButton look="quiet">Release</SubmitButton>
              </form>
            </>
          )}
          {!hosting && open && mine?.status === 'joined' && (
            <form action={leave.bind(null, id)}>
              <SubmitButton look="quiet" confirm="Give up your seat?" confirmNote={late ? 'It is less than 6 hours before the start. If you have not been in the room yet, you get a flag.' : 'Someone else can then take it.'}>Give up my seat</SubmitButton>
            </form>
          )}
          {/* last in the row, so the panel it opens sits below all the buttons */}
          {open && (hosting || mine?.status === 'joined') && <Share path={`/meetings/${id}`} title={meeting.topic} what="class" note="They sign in with their NTU Google account, then book a seat of their own." />}
        </div>
      </Section>

      {isOpenToMe && <GetReady meeting={meeting} userId={user.id} />}

      {hosting && (
        <>
          {poor?.allowed && (
            <Section title="Poor turnout">
              <form action={cancelTurnout.bind(null, id)}>
                <p>Fewer than 70% arrived by minute 15. You can cancel without a flag. Tick students to flag them.</p>
                {poor.absent.map((s) => (
                  <label key={s.id} className="row"><input type="checkbox" name="flag" value={s.id} /> {s.name}</label>
                ))}
                <label>Reason <input name="reason" maxLength={500} required /></label>
                <SubmitButton look="danger">Cancel for poor turnout</SubmitButton>
              </form>
            </Section>
          )}
          <Section title="Students">
            {joined.length === 0 && <p className="text-muted-foreground">Nobody has signed up yet.</p>}
            <ul>
              {joined.map((s) => (
                <li key={s.user_id} className="row justify-between">
                  <Name name={s.profiles.full_name} look={looks[s.user_id]} />
                  <div className="row">
                    {open && <form action={remove.bind(null, id, s.user_id)}><SubmitButton look="quiet" confirm={`Remove ${s.profiles.full_name} from this class?`}>Remove</SubmitButton></form>}
                    {block(s.user_id, s.profiles.full_name)}
                  </div>
                </li>
              ))}
            </ul>
            {removed.length > 0 && (
              <>
                <h3>Removed</h3>
                <ul>
                  {removed.map((s) => (
                    <li key={s.user_id} className="row justify-between">
                      <span>{s.profiles.full_name}</span>
                      <div className="row">
                        {open && <form action={restore.bind(null, id, s.user_id)}><SubmitButton look="quiet">Let back in</SubmitButton></form>}
                        {block(s.user_id, s.profiles.full_name)}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>
          {meeting.status === 'scheduled' && (
            <Fold title="Edit this class">
              {/* a new key after a save, so the form starts again from what was saved */}
              <ClassBuilder key={JSON.stringify(meeting)} meeting={meeting} tutor={user.fullName} action={save.bind(null, id)} submit="Save" agreed={meeting.requested ? { ...meeting, people: joined.length } : undefined} />
            </Fold>
          )}
        </>
      )}

      <Memo meeting={meeting} user={user} />
      <Safety meeting={meeting} user={user} />

      {hosting && (meeting.status === 'scheduled' || (meeting.status === 'live' && Date.parse(meeting.starts_at) > new Date().getTime())) && (
        <Fold title="Cancel this class" className="border-destructive/40">
          <form action={cancel.bind(null, id)}>
            <p>Less than 12 hours before the start, cancelling gives you a flag.</p>
            <label>Reason <textarea name="reason" maxLength={500} required /></label>
            <SubmitButton look="danger">Cancel this class</SubmitButton>
          </form>
        </Fold>
      )}
      {open && !hosting && user.adminLevel !== 'none' && (
        <Section title="Admin" className="border-destructive/40">
          <form action={adminCancel.bind(null, id)}>
            <label className="max-sm:w-full">Reason for cancelling <input name="reason" maxLength={500} required /></label>
            <SubmitButton look="danger">Cancel this class</SubmitButton>
          </form>
        </Section>
      )}
    </>
  );
}
