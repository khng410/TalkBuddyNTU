import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import type { Profile } from '@/lib/auth';
import { listSignups, type Meeting } from '@/lib/meetings';
import { attendanceReport, ratingsFor } from '@/lib/safety';
import { attendanceOf } from '@/lib/points';
import { blockStudent, confirmTicks, rateMeeting } from './actions';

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
        <Section title="Rate this class">
          <form action={rateMeeting.bind(null, meeting.id)}>
            <label>Stars <select name="stars" defaultValue="5">{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label>Comment (only the tutor and admins see it, without your name) <textarea name="comment" maxLength={500} /></label>
            <SubmitButton>Send rating</SubmitButton>
          </form>
        </Section>
      )}

      {hosting && ended && meeting.counted && !meeting.paid_at && (
        <Section title="Who took part?" className="border-cta">
          <form action={confirmTicks.bind(null, meeting.id)}>
            <p>Untick anyone who did not take part. Ticked students who stayed long enough get points. If you send nothing within 24 hours, everyone who stayed long enough gets them.</p>
            {signups.filter((s) => s.status === 'joined').map((s) => (
              <label key={s.user_id} className="row">
                <input type="checkbox" name="took" value={s.user_id} defaultChecked /> {s.profiles.full_name}
              </label>
            ))}
            <SubmitButton look="cta">Confirm and give points</SubmitButton>
          </form>
        </Section>
      )}

      {hosting && ended && (
        <Section title="Attendance">
          <p>{meeting.counted ? 'This class counted for points.' : 'This class did not count for points.'}</p>
          <ul>{(await attendanceReport(user.id, meeting.id)).map((a) => <li key={a.id}>{a.name}: {a.minutes} minutes</li>)}</ul>
        </Section>
      )}

      {ratings && (
        <Section title="Ratings">
          {ratings.length === 0 ? <p>No ratings yet.</p> : <ul>{ratings.map((r, i) => <li key={i}>{'★'.repeat(r.stars)} {r.comment}</li>)}</ul>}
        </Section>
      )}

      {hosting && signups.length > 0 && (
        <Section title="Block">
          {signups.map((s) => (
            <div key={s.user_id} className="row justify-between border-b py-2 last:border-0">
              <span>{s.profiles.full_name}</span>
              <form action={blockStudent.bind(null, meeting.id, s.user_id)}><SubmitButton look="danger">Block</SubmitButton></form>
            </div>
          ))}
        </Section>
      )}

      {(hosting || signups.some((s) => s.user_id === user.id && s.status !== 'held')) && (
        <p><Link href={`/report?meeting=${meeting.id}`}>Report a problem with this class</Link></p>
      )}
    </>
  );
}
