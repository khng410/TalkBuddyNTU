'use server';
import { requireUser } from '@/lib/auth';
import { cancelMeeting, signUp, updateMeeting, withdraw } from '@/lib/meetings';
import { hostAction } from '@/lib/livekit';
import { act } from '@/lib/web';
import { readMeeting } from '../fields';

const page = (id: string) => `/meetings/${encodeURIComponent(id)}`;

export async function join(id: string) {
  await act(page(id), async () => signUp((await requireUser()).id, id));
}
export async function leave(id: string) {
  await act(page(id), async () => withdraw((await requireUser()).id, id));
}
export async function save(id: string, form: FormData) {
  await act(page(id), async () => updateMeeting((await requireUser()).id, id, readMeeting(form)));
}
export async function cancel(id: string) {
  await act(page(id), async () => cancelMeeting((await requireUser()).id, id));
}
export async function remove(id: string, studentId: string) {
  // hostAction also disconnects them if the meeting is running
  await act(page(id), async () => hostAction((await requireUser()).id, id, { type: 'remove', userId: studentId }));
}
