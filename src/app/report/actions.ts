'use server';
import { requireUser } from '@/lib/auth';
import { assertSessionLive } from '@/lib/web';
import { AppError } from '@/lib/errors';
import { said } from '@/lib/lang-server';
import { fileReport, uploadSlots } from '@/lib/integrity';

async function answer<T>(run: (userId: string) => Promise<T>): Promise<{ value?: T; error?: string }> {
  try {
    await assertSessionLive();
    return { value: await run((await requireUser()).id) };
  } catch (e) {
    if (e instanceof AppError) return { error: await said(e.message) };
    throw e;
  }
}

export async function slots(count: number) {
  return answer((id) => uploadSlots(id, count));
}
export async function send(meetingId: string, accusedId: string, reason: string, evidence: { paths: string[]; chatIds: number[] }) {
  return answer((id) => fileReport(id, meetingId, accusedId, reason, evidence));
}
