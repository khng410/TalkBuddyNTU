import 'server-only';
import { RoomServiceClient } from 'livekit-server-sdk';
import { log } from './audit';

// The calls to the video server, and nothing about who may do what: that is in room-access.ts and host-actions.ts

export const rooms = () =>
  new RoomServiceClient(process.env.LIVEKIT_URL!.replace(/^ws/, 'http'), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);

/** LiveKit throws when the room or person is already gone; that is what we wanted anyway. */
export async function ignoreGone(call: Promise<unknown>) {
  await call.catch((e) => {
    if (e?.code !== 'not_found') throw e;
  });
}

/** A class that is over must not carry on in its video room, where the tutor's controls no longer work. */
export async function closeRoom(meetingId: string) {
  try {
    await ignoreGone(rooms().deleteRoom(meetingId));
  } catch {
    // the class stays closed; the cron tries the room again
    await log({ action: 'job.failed', meetingId, reason: 'could not close the room of a finished class' });
  }
}

export const removeFromRoom = (meetingId: string, userId: string) => rooms().removeParticipant(meetingId, userId);

export const listInRoom = (meetingId: string) =>
  rooms()
    .listParticipants(meetingId)
    .catch((e) => {
      if (e?.code === 'not_found') return [];
      throw e;
    });
