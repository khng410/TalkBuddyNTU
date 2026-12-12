import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadProfile } from '@/lib/auth';
import { getMeeting, listSignups, seatsTaken } from '@/lib/meetings';
import { looksFor } from '@/lib/shop';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { Name } from '../../name';
import { MeetingFields } from '../fields';
import { cancel, confirm, join, leave, remove, save } from './actions';
import { Countdown } from './countdown';
import { Safety } from './safety';

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  const { id } = await params;
  const { error } = await searchParams;
  const meeting = await getMeeting(id);
  if (!meeting) notFound();
  const signups = await listSignups(id);
  const joined = signups.filter((s) => s.status === 'joined');
  const mine = signups.find((s) => s.user_id === user.id);
  const hosting = meeting.tutor_id === user.id;
  const held = mine?.status === 'held' && Date.parse(mine.hold_expires_at!) > new Date().getTime();
  const open = meeting.status === 'scheduled' || meeting.status === 'live';
  const looks = await looksFor([meeting.tutor_id, ...joined.map((s) => s.user_id)]);

  return (
    <>
      <h1>{meeting.topic}</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <p>
        {meeting.language}, {meeting.level}. {formatVN(meeting.starts_at)}, {meeting.length_min} minutes, with{' '}
        <Name name={(await loadProfile(meeting.tutor_id)).fullName} look={looks[meeting.tutor_id]} />. {await seatsTaken(id)} of {meeting.seats} seats taken. Status: {meeting.status}.
      </p>

      {open && (hosting || mine?.status === 'joined') && <p><Link href={`/meetings/${id}/room`}>Enter the room</Link></p>}
      {!hosting && open && (!mine || (mine.status === 'held' && !held)) && <form action={join.bind(null, id)}><button>Book a seat</button></form>}
      {held && (
        <div className="row">
          <p>Your seat is held for <Countdown until={mine!.hold_expires_at!} />.</p>
          <form action={confirm.bind(null, id)}><button>Confirm booking</button></form>
          <form action={leave.bind(null, id)}><button>Release</button></form>
        </div>
      )}
      {!hosting && open && mine?.status === 'joined' && (
        <form action={leave.bind(null, id)}><p>You are booked.</p><button>Give up my seat</button></form>
      )}
      {mine?.status === 'removed' && <p>You were removed from this meeting.</p>}

      {hosting && (
        <>
          <h2>Students</h2>
          {joined.length === 0 && <p>Nobody has signed up yet.</p>}
          <ul>
            {joined.map((s) => (
              <li key={s.user_id} className="row">
                <Name name={s.profiles.full_name} look={looks[s.user_id]} />
                {open && <form action={remove.bind(null, id, s.user_id)}><button>Remove</button></form>}
              </li>
            ))}
          </ul>
          {meeting.status === 'scheduled' && (
            <>
              <h2>Edit</h2>
              <form action={save.bind(null, id)}>
                <MeetingFields meeting={meeting} />
                <button>Save</button>
              </form>
              <form action={cancel.bind(null, id)}><button>Cancel this meeting</button></form>
            </>
          )}
        </>
      )}
      <Safety meeting={meeting} user={user} />
    </>
  );
}
