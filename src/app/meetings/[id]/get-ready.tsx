import { Section } from '@/components/section';
import { prepFor } from '@/lib/cards';
import type { Meeting } from '@/lib/meetings';
import { studentNote } from '@/lib/memo';
import { MyNotes } from './room/notes';

/** Before the class: the questions, and for a student a private place to write ideas. */
export async function GetReady({ meeting, userId }: { meeting: Meeting; userId: string }) {
  const hosting = meeting.tutor_id === userId;
  const cards = prepFor(meeting);
  const own = meeting.questions.length > 0;
  const how = meeting.status === 'scheduled' ? ' Write your own under “Edit this class”.' : '';
  return (
    <Section title="Get ready">
      <p className="text-muted-foreground max-w-prose">
        {hosting
          ? own
            ? 'Your students see these questions before the class.'
            : cards.length > 0
              ? `Your students see these ready questions.${how}`
              : `Your students have no questions to prepare yet.${how}`
          : cards.length > 0
            ? 'You may be asked these in class. Try saying your answers aloud.'
            : 'Your tutor has not added questions. Think about the topic, and note some words you want to use.'}
      </p>
      {cards.length > 0 && (
        <ul className="m-0 grid max-w-prose list-none gap-4 p-0">
          {cards.map((c) => (
            <li key={c.question}>
              <p className="m-0 font-bold wrap-anywhere">{c.question}</p>
              {c.starters.length > 0 && <p className="text-muted-foreground m-0 mt-0.5 flex flex-wrap gap-x-4 text-sm">{c.starters.map((s) => <span key={s}>“{s}”</span>)}</p>}
            </li>
          ))}
        </ul>
      )}
      {!hosting && (
        <div className="mt-6">
          <h3 className="mb-2">My notes</h3>
          {/* the box brings a little room for its ring; here it lines up with the text above */}
          <div className="-mx-1"><MyNotes meetingId={meeting.id} first={await studentNote(userId, meeting.id)} rows={5} hint="Only you can read this. You see it in the room too, and after the class if you came." /></div>
        </div>
      )}
    </Section>
  );
}
