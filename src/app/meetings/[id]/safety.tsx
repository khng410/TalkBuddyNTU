import type { Profile } from '@/lib/auth';
import { listSignups, type Meeting } from '@/lib/meetings';
import { attendanceReport, ratingsFor } from '@/lib/safety';
import { attendanceOf } from '@/lib/points';
import { blockStudent, confirmTicks, rateMeeting, reportStudent } from './actions';

/** Ratings, attendance, reporting and blocking: what each person sees depends on their part in the meeting. */
export async function Safety({ meeting, user }: { meeting: Meeting; user: Profile }) {
  const hosting = meeting.tutor_id === user.id;
  const ended = meeting.status === 'ended';
  const signups = await listSignups(meeting.id);
  const attended = ended && !hosting && signups.some((s) => s.user_id === user.id && s.status === 'joined') && (await attendanceOf(meeting.id))[user.id];
  const ratings = ended && (hosting || user.adminLevel !== 'none') ? await ratingsFor(user.id, meeting.id) : null;

  return (
    <>
      {attended && (
        <>
          <h2>Rate this meeting</h2>
          <form action={rateMeeting.bind(null, meeting.id)}>
            <label>Stars <select name="stars" defaultValue="5">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label>Comment (only the tutor and admins see it, without your name) <textarea name="comment" maxLength={500} /></label>
            <button>Send rating</button>
          </form>
        </>
      )}

      {hosting && ended && meeting.counted && !meeting.paid_at && (
        <>
          <h2>Who took part?</h2>
          <form action={confirmTicks.bind(null, meeting.id)}>
            <p>Ticked students who stayed long enough get points. If you send nothing within 24 hours, those you allowed to speak are used.</p>
            {signups.filter((s) => s.status === 'joined').map((s) => (
              <label key={s.user_id} className="row">
                <input type="checkbox" name="took" value={s.user_id} defaultChecked={s.spoke} /> {s.profiles.full_name}
              </label>
            ))}
            <button>Confirm and give points</button>
          </form>
        </>
      )}

      {hosting && ended && (
        <>
          <h2>Attendance</h2>
          <p>{meeting.counted ? 'This meeting counted for points.' : 'This meeting did not count for points.'}</p>
          <ul>{(await attendanceReport(user.id, meeting.id)).map((a) => <li key={a.id}>{a.name}: {a.minutes} minutes</li>)}</ul>
        </>
      )}

      {ratings && (
        <>
          <h2>Ratings</h2>
          {ratings.length === 0 ? <p>No ratings yet.</p> : <ul>{ratings.map((r, i) => <li key={i}>{'★'.repeat(r.stars)} {r.comment}</li>)}</ul>}
        </>
      )}

      {hosting && signups.length > 0 && (
        <>
          <h2>Report or block</h2>
          {signups.map((s) => (
            <div key={s.user_id} className="row">
              <span>{s.profiles.full_name}</span>
              <form action={reportStudent.bind(null, meeting.id, s.user_id)} className="row">
                <input name="reason" aria-label={`Reason for reporting ${s.profiles.full_name}`} placeholder="Reason" maxLength={500} required />
                <button>Report</button>
              </form>
              <form action={blockStudent.bind(null, meeting.id, s.user_id)}><button>Block</button></form>
            </div>
          ))}
        </>
      )}
    </>
  );
}
