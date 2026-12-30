import { getT } from '@/lib/lang-server';
import Link from 'next/link';
import type { Profile } from '@/lib/auth';
import { listSignups, type Meeting } from '@/lib/meetings';

/** Reporting on a class that has not ended; a finished one has this in its logbook. */
export async function Safety({ meeting, user }: { meeting: Meeting; user: Profile }) {
  const t = await getT();
  const hosting = meeting.tutor_id === user.id;
  const signups = await listSignups(meeting.id);

  return (
    <>
      {(hosting || signups.some((s) => s.user_id === user.id && s.status !== 'held')) && (
        <p><Link href={`/report?meeting=${meeting.id}`}>{t('Report a problem with this class', 'Báo cáo vấn đề ở lớp này')}</Link></p>
      )}
    </>
  );
}
