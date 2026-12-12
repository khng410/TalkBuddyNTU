'use server';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { hostAction, type HostAction } from '@/lib/livekit';

export async function host(meetingId: string, action: HostAction): Promise<{ error?: string }> {
  try {
    await hostAction((await requireUser()).id, meetingId, action);
    return {};
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}
