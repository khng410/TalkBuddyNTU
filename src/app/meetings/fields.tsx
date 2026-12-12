import type { Meeting, MeetingInput } from '@/lib/meetings';
import { parseVN, toInputVN } from '@/lib/time';

export function readMeeting(form: FormData): MeetingInput {
  const text = (key: string) => String(form.get(key) ?? '');
  return {
    topic: text('topic'),
    language: text('language'),
    level: text('level'),
    startsAt: parseVN(text('startsAt')),
    lengthMin: Number(text('lengthMin')),
    seats: Number(text('seats')),
  };
}

export function MeetingFields({ meeting }: { meeting?: Meeting }) {
  return (
    <>
      <label>Topic <input name="topic" defaultValue={meeting?.topic} maxLength={120} required /></label>
      <label>Language <input name="language" defaultValue={meeting?.language} maxLength={120} required /></label>
      <label>Level <input name="level" defaultValue={meeting?.level} maxLength={120} required /></label>
      <label>
        Start (Vietnam time)
        <input type="datetime-local" name="startsAt" defaultValue={meeting && toInputVN(new Date(meeting.starts_at))} required />
      </label>
      <label>Length in minutes <input type="number" name="lengthMin" min={30} max={60} defaultValue={meeting?.length_min ?? 45} required /></label>
      <label>Student seats <input type="number" name="seats" min={3} max={7} defaultValue={meeting?.seats ?? 5} required /></label>
    </>
  );
}
