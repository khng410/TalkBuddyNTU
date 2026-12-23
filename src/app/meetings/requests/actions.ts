'use server';
import { requireAdmin, requireUser } from '@/lib/auth';
import { joinRequest, leaveRequest, removeRequest } from '@/lib/requests';
import { act } from '@/lib/web';

const page = (id: string) => `/meetings/requests/${encodeURIComponent(id)}`;

export async function join(id: string) {
  await act(page(id), async () => joinRequest((await requireUser()).id, id), `${page(id)}?new=joined`);
}
export async function leave(id: string) {
  // the request may be gone with its last person, so back to the list
  await act(page(id), async () => leaveRequest((await requireUser()).id, id), '/meetings/requests');
}
export async function remove(id: string) {
  await act(page(id), async () => removeRequest((await requireAdmin()).id, id), '/meetings/requests');
}
