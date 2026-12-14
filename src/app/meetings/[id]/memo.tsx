import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import type { Profile } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import type { Meeting } from '@/lib/meetings';
import { memo, tutorNotes } from '@/lib/memo';
import { formatVN } from '@/lib/time';
import { saveNotes, saveNote } from './actions';

/** The tutor's notes form while the class runs or after it, and the memo once it has ended. */
export async function Memo({ meeting, user }: { meeting: Meeting; user: Profile }) {
  const hosting = meeting.tutor_id === user.id;
  const page =
    meeting.status === 'ended'
      ? await memo(user.id, meeting.id).catch((e) => {
          if (e instanceof AppError) return null;
          throw e;
        })
      : null;
  const notes = hosting && meeting.status !== 'cancelled' ? await tutorNotes(meeting.id) : null;

  return (
    <>
      {hosting && meeting.status !== 'cancelled' && (
        <Section title="Notes for the class">
          <form action={saveNotes.bind(null, meeting.id)}>
            <label>Useful words <textarea name="words" maxLength={2000} defaultValue={notes?.words} /></label>
            <label>Common mistakes <textarea name="mistakes" maxLength={2000} defaultValue={notes?.mistakes} /></label>
            <label>What to practise next <textarea name="practise" maxLength={2000} defaultValue={notes?.practise} /></label>
            <SubmitButton>Save notes</SubmitButton>
          </form>
        </Section>
      )}

      {page && (
        <Section title="Memo">
          <p>{page.topic} ({page.language}, {page.level}), {formatVN(page.startsAt)}</p>
          <p>Took part: {page.attended.join(', ') || 'nobody'}</p>
          {!hosting && <p>You were in the room for {page.minutes} minutes.</p>}
          {!hosting && page.notes && (
            <dl>
              <dt>Useful words</dt><dd>{page.notes.words}</dd>
              <dt>Common mistakes</dt><dd>{page.notes.mistakes}</dd>
              <dt>What to practise next</dt><dd>{page.notes.practise}</dd>
            </dl>
          )}
          {page.chat.length > 0 && (
            <>
              <h3>Chat</h3>
              <ul className="chat">{page.chat.map((c) => <li key={c.id}><strong>{c.name}:</strong> {c.text}</li>)}</ul>
            </>
          )}
          <form action={saveNote.bind(null, meeting.id)}>
            <label>My private notes <textarea name="note" maxLength={4000} defaultValue={page.myNote} /></label>
            <SubmitButton>Save my notes</SubmitButton>
          </form>
        </Section>
      )}
    </>
  );
}
