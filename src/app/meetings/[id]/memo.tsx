import { Section } from '@/components/section';
import type { Profile } from '@/lib/auth';
import type { Meeting } from '@/lib/meetings';
import { tutorNotes } from '@/lib/memo';
import { saveNotes } from './actions';
import { NotesForm } from './logbook-view';

/** The tutor's notes form before and during the class; afterwards it is part of the logbook. */
export async function Memo({ meeting, user }: { meeting: Meeting; user: Profile }) {
  if (meeting.tutor_id !== user.id || meeting.status === 'cancelled') return null;
  return (
    <Section title="Notes for the class">
      <NotesForm notes={await tutorNotes(meeting.id)} action={saveNotes.bind(null, meeting.id)} />
    </Section>
  );
}
