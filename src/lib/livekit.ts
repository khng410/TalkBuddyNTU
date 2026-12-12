import 'server-only';
import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk';
import { log } from './audit';
import type { Profile } from './auth';
import { db } from './db';
import { AppError } from './errors';
import { assertNotOver, getMeeting, ownMeeting, removeStudent, type Meeting } from './meetings';
import { endMeeting } from './points';
import { opensAt, RULES } from './settle';

export type HostAction =
  | { type: 'mute' | 'remove'; userId: string }
  | { type: 'lock' | 'screenShare'; on: boolean }
  | { type: 'end' };

const rooms = () =>
  new RoomServiceClient(process.env.LIVEKIT_URL!.replace(/^ws/, 'http'), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);

/** LiveKit throws when the room or person is already gone; that is what we wanted anyway. */
export async function ignoreGone(call: Promise<unknown>) {
  await call.catch((e) => {
    if (e?.code !== 'not_found') throw e;
  });
}

const sources = (meeting: Meeting, userId: string) => {
  const basic = [TrackSource.CAMERA, TrackSource.MICROPHONE];
  return userId === meeting.tutor_id || meeting.screen_share
    ? [...basic, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO]
    : basic;
};

async function mayJoin(user: Profile, meeting: Meeting) {
  if (!user.isActive) throw new AppError('Your account is deactivated');
  if (meeting.status === 'ended' || meeting.status === 'cancelled') throw new AppError('This meeting is closed');
  const start = Date.parse(meeting.starts_at);
  if (Date.now() < start - 10 * 60_000) throw new AppError('The room opens 10 minutes before the start');

  const { data: attended, error } = await db().from('attendance').select('user_id, joined_at').eq('meeting_id', meeting.id);
  if (error) throw error;
  const tutorJoins = attended.filter((a) => a.user_id === meeting.tutor_id && a.joined_at).map((a) => Date.parse(a.joined_at));
  // closes 60 minutes after it began: the scheduled start, or later if the tutor arrived late
  if (Date.now() >= opensAt(start, tutorJoins) + RULES.maxMinutes * 60_000) throw new AppError('This meeting is closed');

  if (user.id === meeting.tutor_id) {
    if (user.tutorStatus !== 'approved') throw new AppError('Your tutor approval was removed');
    return;
  }
  const [signup, block] = await Promise.all([
    db().from('signups').select('status').eq('meeting_id', meeting.id).eq('user_id', user.id).maybeSingle(),
    db().from('blocks').select('student_id').eq('tutor_id', meeting.tutor_id).eq('student_id', user.id).maybeSingle(),
  ]);
  if (signup.error) throw signup.error;
  if (block.error) throw block.error;
  if (block.data) throw new AppError("You cannot join this tutor's meetings");
  if (signup.data?.status !== 'joined') throw new AppError('You are not signed up for this meeting');
  if (meeting.locked && !attended.some((a) => a.user_id === user.id)) throw new AppError('The tutor has locked this room');
}

export async function joinToken(user: Profile, meetingId: string): Promise<string> {
  const meeting = await getMeeting(meetingId);
  if (!meeting) throw new AppError('This meeting does not exist');
  await mayJoin(user, meeting);
  // departureTimeout: a short network drop must not finish the room
  await rooms().createRoom({ name: meeting.id, maxParticipants: 8, emptyTimeout: 600, departureTimeout: 300 });
  const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
    identity: user.id,
    name: user.fullName,
    ttl: '10m',
  });
  token.addGrant({
    roomJoin: true,
    room: meeting.id,
    canSubscribe: true,
    canPublish: true,
    canPublishSources: sources(meeting, user.id),
  });
  return token.toJwt();
}

async function setMeeting(id: string, change: Partial<Meeting>) {
  const { error } = await db().from('meetings').update(change).eq('id', id);
  if (error) throw error;
}

export async function hostAction(tutorId: string, meetingId: string, action: HostAction): Promise<void> {
  const meeting = await ownMeeting(tutorId, meetingId);
  assertNotOver(meeting);
  const service = rooms();
  await log({ actorId: tutorId, action: `room.${action.type}`, meetingId, subjectId: 'userId' in action ? action.userId : undefined, new: 'on' in action ? action.on : undefined });
  switch (action.type) {
    case 'remove':
      await removeStudent(tutorId, meetingId, action.userId);
      await ignoreGone(service.removeParticipant(meetingId, action.userId));
      return;
    case 'mute': {
      const person = await service.getParticipant(meetingId, action.userId).catch((e) => {
        if (e?.code === 'not_found') throw new AppError('That student is not in the room');
        throw e;
      });
      for (const track of person.tracks.filter((t) => t.source === TrackSource.MICROPHONE)) {
        await service.mutePublishedTrack(meetingId, action.userId, track.sid, true);
      }
      return;
    }
    case 'lock':
      return setMeeting(meetingId, { locked: action.on });
    case 'screenShare': {
      await setMeeting(meetingId, { screen_share: action.on });
      const present = await service.listParticipants(meetingId).catch(() => []);
      for (const person of present.filter((p) => p.identity !== meeting.tutor_id)) {
        await ignoreGone(
          service.updateParticipant(meetingId, person.identity, {
            permission: {
              canSubscribe: true,
              canPublish: true,
              canPublishData: true,
              canPublishSources: sources({ ...meeting, screen_share: action.on }, person.identity),
            },
          }),
        );
      }
      return;
    }
    case 'end':
      // settle first: deleting the room sends its own events
      await endMeeting(meetingId, Date.now());
      return ignoreGone(service.deleteRoom(meetingId));
  }
}

export const removeRoom = (meetingId: string) => rooms().deleteRoom(meetingId);
export const removeFromRoom = (meetingId: string, userId: string) => rooms().removeParticipant(meetingId, userId);
