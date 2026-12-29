import 'server-only';
import { TrackSource } from 'livekit-server-sdk';
import { log } from './audit';
import { db } from './db';
import { AppError } from './errors';
import { closeRoom, ignoreGone, listInRoom, removeFromRoom, rooms } from './livekit';
import { assertNotOver, ownMeeting, removeStudent, restoreStudent, type Meeting } from './meetings';
import { endMeeting } from './points';
import { recordPresent } from './presence';
import { applyPermissions } from './room-access';

export type HostAction =
  | { type: 'allowMic' | 'declineHand' | 'micOff' | 'cameraOff' | 'allowCamera' | 'remove' | 'restore'; userId: string }
  | { type: 'lock' | 'screenShare' | 'micAll' | 'cameraAll'; on: boolean }
  | { type: 'end' };

async function setSeat(meetingId: string, userId: string, change: Record<string, unknown>) {
  const { data, error } = await db()
    .from('signups')
    .update(change)
    .eq('meeting_id', meetingId)
    .eq('user_id', userId)
    .eq('status', 'joined')
    .select('user_id');
  if (error) throw error;
  if (!data.length) throw new AppError('That student is not in this class');
}

/** Turns a student's track off. There is deliberately nothing here that turns one on. */
async function silence(meetingId: string, userId: string, source: TrackSource) {
  const person = await rooms()
    .getParticipant(meetingId, userId)
    .catch((e) => {
      if (e?.code === 'not_found') return null;
      throw e;
    });
  for (const track of person?.tracks.filter((t) => t.source === source) ?? []) {
    await ignoreGone(rooms().mutePublishedTrack(meetingId, userId, track.sid, true));
  }
}

const studentsInRoom = async (meeting: Meeting) =>
  (await listInRoom(meeting.id)).map((p) => p.identity).filter((id) => id !== meeting.tutor_id);

/** The same change for every seat, held ones too, in the room or not; `off` also switches that track off for those present. */
async function setEveryone(meeting: Meeting, change: Record<string, unknown>, off: TrackSource | null) {
  const { error } = await db().from('signups').update(change).eq('meeting_id', meeting.id);
  if (error) throw error;
  for (const userId of await studentsInRoom(meeting)) {
    if (off !== null) await silence(meeting.id, userId, off);
    await applyPermissions(meeting, userId);
  }
}

async function setMeeting(id: string, change: Partial<Meeting>) {
  const { error } = await db().from('meetings').update(change).eq('id', id);
  if (error) throw error;
}

export async function hostAction(tutorId: string, meetingId: string, action: HostAction): Promise<void> {
  const meeting = await ownMeeting(tutorId, meetingId);
  assertNotOver(meeting);
  // ending it now would drop the class with no flag for the tutor and no word to the students
  if (action.type === 'end' && Date.now() < Date.parse(meeting.starts_at)) {
    throw new AppError('This class has not started yet. If you cannot teach it, cancel it on the class page.');
  }
  await log({ actorId: tutorId, action: `room.${action.type}`, meetingId, subjectId: 'userId' in action ? action.userId : undefined, new: 'on' in action ? action.on : undefined });
  switch (action.type) {
    case 'remove':
      await removeStudent(tutorId, meetingId, action.userId);
      await ignoreGone(removeFromRoom(meetingId, action.userId));
      return;
    case 'restore':
      return restoreStudent(tutorId, meetingId, action.userId);
    case 'declineHand':
      return setSeat(meetingId, action.userId, { hand_raised_at: null });
    case 'allowMic':
      await setSeat(meetingId, action.userId, { mic_allowed: true });
      return applyPermissions(meeting, action.userId);
    case 'micOff':
      await setSeat(meetingId, action.userId, { mic_allowed: false });
      await silence(meetingId, action.userId, TrackSource.MICROPHONE);
      return applyPermissions(meeting, action.userId);
    case 'cameraOff':
      await setSeat(meetingId, action.userId, { cam_blocked: true });
      await silence(meetingId, action.userId, TrackSource.CAMERA);
      return applyPermissions(meeting, action.userId);
    case 'allowCamera':
      await setSeat(meetingId, action.userId, { cam_blocked: false });
      return applyPermissions(meeting, action.userId);
    case 'micAll':
      await setMeeting(meetingId, { mics_off: !action.on });
      return setEveryone(meeting, { mic_allowed: action.on }, action.on ? null : TrackSource.MICROPHONE);
    case 'cameraAll':
      await setMeeting(meetingId, { cameras_off: !action.on });
      return setEveryone(meeting, { cam_blocked: !action.on }, action.on ? null : TrackSource.CAMERA);
    case 'lock':
      // whoever is inside now counts as having been here, even if their join message is still on its way
      if (action.on) await recordPresent(meetingId, meeting.tutor_id);
      return setMeeting(meetingId, { locked: action.on });
    case 'screenShare': {
      await setMeeting(meetingId, { screen_share: action.on });
      for (const userId of await studentsInRoom(meeting)) await applyPermissions({ ...meeting, screen_share: action.on }, userId);
      return;
    }
    case 'end':
      // settle first: deleting the room sends its own events
      await endMeeting(meetingId, Date.now());
      return closeRoom(meetingId);
  }
}
