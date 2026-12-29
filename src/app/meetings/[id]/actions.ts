'use server';
import { requireAdmin, requireUser } from '@/lib/auth';
import { cancelByAdmin, cancelByTutor, cancelForTurnout } from '@/lib/cancel';
import { book, confirmBooking, updateMeeting, withdraw } from '@/lib/meetings';
import { hostAction } from '@/lib/host-actions';
import { saveStudentNote, saveTutorNotes } from '@/lib/memo';
import { confirmParticipants } from '@/lib/points';
import { practisedAll } from '@/lib/word-memory';
import { block, rate } from '@/lib/safety';
import { act, answer, attempt } from '@/lib/web';
import { readMeeting } from '../fields';

const page = (id: string) => `/meetings/${encodeURIComponent(id)}`;

export async function join(id: string) {
  await act(page(id), async () => book((await requireUser()).id, id));
}
export async function confirm(id: string) {
  await act(page(id), async () => confirmBooking((await requireUser()).id, id), `${page(id)}?booked=1`);
}
export async function leave(id: string) {
  await act(page(id), async () => withdraw((await requireUser()).id, id));
}
export async function save(id: string, _: { error: string }, form: FormData) {
  return attempt(page(id), async () => updateMeeting((await requireUser()).id, id, readMeeting(form)));
}
export async function cancel(id: string, form: FormData) {
  await act(page(id), async () => cancelByTutor((await requireUser()).id, id, String(form.get('reason') ?? '')));
}
export async function cancelTurnout(id: string, form: FormData) {
  await act(page(id), async () =>
    cancelForTurnout((await requireUser()).id, id, String(form.get('reason') ?? ''), form.getAll('flag').map(String)),
  );
}
export async function adminCancel(id: string, form: FormData) {
  await act(page(id), async () => cancelByAdmin((await requireAdmin()).id, id, String(form.get('reason') ?? '')));
}
export async function remove(id: string, studentId: string) {
  // hostAction also disconnects them if the meeting is running
  await act(page(id), async () => hostAction((await requireUser()).id, id, { type: 'remove', userId: studentId }));
}
export async function restore(id: string, studentId: string) {
  await act(page(id), async () => hostAction((await requireUser()).id, id, { type: 'restore', userId: studentId }));
}
export async function confirmTicks(id: string, form: FormData) {
  await act(page(id), async () => confirmParticipants((await requireUser()).id, id, form.getAll('took').map(String)));
}
export async function saveNotes(id: string, form: FormData) {
  const field = (name: string) => String(form.get(name) ?? '');
  await act(page(id), async () =>
    saveTutorNotes((await requireUser()).id, id, { words: field('words'), mistakes: field('mistakes'), practise: field('practise') }),
  );
}
export async function saveNote(id: string, form: FormData) {
  await act(page(id), async () => saveStudentNote((await requireUser()).id, id, String(form.get('note') ?? '')));
}
export async function practised(id: string) {
  return answer(page(id), async () => {
    await practisedAll((await requireUser()).id, id);
    return '';
  });
}
export async function rateMeeting(id: string, form: FormData) {
  await act(page(id), async () => rate((await requireUser()).id, id, Number(form.get('stars')), String(form.get('comment') ?? '')));
}
export async function blockStudent(id: string, studentId: string) {
  await act(page(id), async () => block((await requireUser()).id, studentId), `${page(id)}?blocked=${encodeURIComponent(studentId)}`);
}
