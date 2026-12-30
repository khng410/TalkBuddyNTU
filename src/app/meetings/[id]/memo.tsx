import { getT } from '@/lib/lang-server';
import Link from 'next/link';
import { Fold } from '@/components/fold';
import type { Profile } from '@/lib/auth';
import type { Meeting } from '@/lib/meetings';
import { tutorNotes } from '@/lib/memo';
import { saveNotes } from './actions';
import { NotesForm } from './logbook-view';

/** The tutor's notes form before the class; while it runs they are written in the room only, afterwards in the logbook. */
export async function Memo({ meeting, user }: { meeting: Meeting; user: Profile }) {
  const t = await getT();
  if (meeting.tutor_id !== user.id || meeting.status === 'cancelled') return null;
  return (
    <Fold title={t('Notes for the class', 'Ghi chú cho lớp')}>
      {meeting.status === 'live' ? (
        <p className="m-0">{t('The class is running.', 'Lớp đang diễn ra.')} <Link href={`/meetings/${meeting.id}/room`} className="font-bold">{t('Write your notes in the room', 'Viết ghi chú trong phòng học')}</Link></p>
      ) : (
        <NotesForm notes={await tutorNotes(meeting.id)} action={saveNotes.bind(null, meeting.id)} />
      )}
    </Fold>
  );
}
