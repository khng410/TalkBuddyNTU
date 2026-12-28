import type { MeetingInput } from '@/lib/meetings';
import { parseVN } from '@/lib/time';

export function readMeeting(form: FormData): MeetingInput {
  const text = (key: string) => String(form.get(key) ?? '');
  return {
    topic: text('topic'),
    about: text('about'),
    questions: text('questions'),
    language: text('language'),
    level: text('level'),
    startsAt: parseVN(text('startsAt')),
    lengthMin: Number(text('lengthMin')),
    seats: Number(text('seats')),
  };
}
