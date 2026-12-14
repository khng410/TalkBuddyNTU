import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadProfile } from '@/lib/auth';
import { turnout } from '@/lib/cancel';
import { getMeeting, listSignups, seatsTaken } from '@/lib/meetings';
import { listBlocked } from '@/lib/safety';
import { looksFor } from '@/lib/shop';
import { formatVN } from '@/lib/time';
import { signedIn } from '@/lib/web';
import { Name } from '../../name';
import { MeetingFields } from '../fields';
import { adminCancel, cancel, cancelTurnout, confirm, join, leave, remove, restore, save } from './actions';
import { Countdown } from './countdown';
import { Memo } from './memo';
import { Safety } from './safety';

export default async function MeetingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; blocked?: string }> }) {
  const user = await signedIn();
  const { id } = await params;
  const { error, blocked } = await searchParams;
  const meeting = await getMeeting(id);
  if (!meeting) notFound();
  const signups = await listSignups(id);
  const joined = signups.filter((s) => s.status === 'joined');
  const mine = signups.find((s) => s.user_id === user.id);
  const hosting = meeting.tutor_id === user.id;
  const held = mine?.status === 'held' && Date.parse(mine.hold_expires_at!) > new Date().getTime();
  const open = meeting.status === 'scheduled' || meeting.status === 'live';
  const poor = hosting && open ? await turnout(id) : null;
  const removed = signups.filter((s) => s.status === 'removed');
  // the name comes from the block list, never from the address bar
  const justBlocked = hosting && blocked ? (await listBlocked(user.id)).find((b) => b.id === blocked) : undefined;
  const looks = await looksFor([meeting.tutor_id, ...joined.map((s) => s.user_id)]);

  return (
    <>
      <h1>{meeting.topic}</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {justBlocked && <p role="status">{justBlocked.name} is now blocked from your classes. You can unblock them on the <Link href="/tutor/apply">Tutoring page</Link>.</p>}
      {meeting.status === 'cancelled' && <p>Cancelled: {meeting.cancel_reason}</p>}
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
          {poor?.allowed && (
            <>
              <h2>Poor turnout</h2>
              <form action={cancelTurnout.bind(null, id)}>
                <p>Fewer than 70% arrived by minute 15. You can cancel without a flag. Tick students to flag them.</p>
                {poor.absent.map((s) => (
                  <label key={s.id} className="row"><input type="checkbox" name="flag" value={s.id} /> {s.name}</label>
                ))}
                <label>Reason <input name="reason" maxLength={500} required /></label>
                <button>Cancel for poor turnout</button>
              </form>
            </>
          )}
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
          {open && removed.length > 0 && (
            <>
              <h3>Removed</h3>
              <ul>
                {removed.map((s) => (
                  <li key={s.user_id} className="row">
                    <span>{s.profiles.full_name}</span>
                    <form action={restore.bind(null, id, s.user_id)}><button>Let back in</button></form>
                  </li>
                ))}
              </ul>
            </>
          )}
          {meeting.status === 'scheduled' && (
            <>
              <h2>Edit</h2>
              <form action={save.bind(null, id)}>
                <MeetingFields meeting={meeting} />
                <button>Save</button>
              </form>
              <h2>Cancel this class</h2>
              <form action={cancel.bind(null, id)}>
                <p>Less than 12 hours before the start, cancelling gives you a flag.</p>
                <label>Reason <textarea name="reason" maxLength={500} required /></label>
                <button>Cancel this class</button>
              </form>
            </>
          )}
        </>
      )}
      {open && !hosting && user.adminLevel !== 'none' && (
        <form action={adminCancel.bind(null, id)}>
          <label>Admin: reason for cancelling <input name="reason" maxLength={500} required /></label>
          <button>Cancel this class</button>
        </form>
      )}
      <Memo meeting={meeting} user={user} />
      <Safety meeting={meeting} user={user} />
    </>
  );
}
