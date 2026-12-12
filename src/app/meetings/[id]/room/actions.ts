'use server';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { hostAction, type HostAction } from '@/lib/livekit';
import { lowerHand, raiseHand, roomState, type RoomState } from '@/lib/room';

type Result = { state?: RoomState; error?: string };

/** Runs one thing and returns the room as it then is. */
async function then(meetingId: string, run: (userId: string) => Promise<unknown>): Promise<Result> {
  try {
    const { id } = await requireUser();
    await run(id);
    return { state: await roomState(id, meetingId) };
  } catch (e) {
    if (e instanceof AppError) return { error: e.message };
    throw e;
  }
}

export async function host(meetingId: string, action: HostAction) {
  return then(meetingId, (id) => hostAction(id, meetingId, action));
}
export async function hand(meetingId: string, raised: boolean) {
  return then(meetingId, (id) => (raised ? raiseHand : lowerHand)(id, meetingId));
}
export async function state(meetingId: string) {
  return then(meetingId, async () => {});
}
