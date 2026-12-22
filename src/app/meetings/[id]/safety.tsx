import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import Link from 'next/link';
import type { Profile } from '@/lib/auth';
import { listSignups, type Meeting } from '@/lib/meetings';
import { blockStudent } from './actions';

/** Blocking and reporting on a class that has not ended; a finished one has these in its logbook. */
export async function Safety({ meeting, user }: { meeting: Meeting; user: Profile }) {
  const hosting = meeting.tutor_id === user.id;
  const signups = await listSignups(meeting.id);

  return (
    <>
      {hosting && signups.length > 0 && (
        <Section title="Block">
          {signups.map((s) => (
            <div key={s.user_id} className="row justify-between border-b py-2 last:border-0">
              <span>{s.profiles.full_name}</span>
              <form action={blockStudent.bind(null, meeting.id, s.user_id)}><SubmitButton look="danger" confirm={`Block ${s.profiles.full_name} from all your classes?`}>Block</SubmitButton></form>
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
