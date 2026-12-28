import Link from 'next/link';
import { Fold } from '@/components/fold';
import type { Profile } from '@/lib/auth';
import type { Meeting } from '@/lib/meetings';
import { tutorNotes } from '@/lib/memo';
import { saveNotes } from './actions';
import { NotesForm } from './logbook-view';

/** The tutor's notes form before the class; while it runs they are written in the room only, afterwards in the logbook. */
export async function Memo({ meeting, user }: { meeting: Meeting; user: Profile }) {
  if (meeting.tutor_id !== user.id || meeting.status === 'cancelled') return null;
  return (
    <Fold title="Notes for the class">
      {meeting.status === 'live' ? (
        <p className="m-0">The class is running. <Link href={`/meetings/${meeting.id}/room`} className="font-bold">Write your notes in the room</Link></p>
      ) : (
        <NotesForm notes={await tutorNotes(meeting.id)} action={saveNotes.bind(null, meeting.id)} />
      )}
    </Fold>
  );
}
