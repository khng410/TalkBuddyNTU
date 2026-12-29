import 'server-only';
import { AccessToken, TrackSource } from 'livekit-server-sdk';
import { log } from './audit';
import type { Profile } from './auth';
import { db } from './db';
import { AppError } from './errors';
import { ignoreGone, rooms } from './livekit';
import { getMeeting, type Meeting } from './meetings';
import { roomOpensAt } from './room-clock';
import { RULES } from './settle';

type Seat = { mic_allowed: boolean; cam_blocked: boolean };

function sources(meeting: Meeting, userId: string, seat: Seat | null) {
  const { CAMERA, MICROPHONE, SCREEN_SHARE, SCREEN_SHARE_AUDIO } = TrackSource;
  if (userId === meeting.tutor_id) return [CAMERA, MICROPHONE, SCREEN_SHARE, SCREEN_SHARE_AUDIO];
  return [
    ...(seat?.cam_blocked ? [] : [CAMERA]),
    ...(seat?.mic_allowed ? [MICROPHONE] : []),
    // no screen-share audio: it would be a second microphone the tutor does not control
    ...(meeting.screen_share ? [SCREEN_SHARE] : []),
  ];
}

function permission(meeting: Meeting, userId: string, seat: Seat | null) {
  const list = sources(meeting, userId, seat);
  // LiveKit reads an empty source list as "everything", so publishing is switched off instead
  return { canSubscribe: true, canPublish: list.length > 0, canPublishData: false, canPublishSources: list };
}

async function seatOf(meetingId: string, userId: string): Promise<Seat | null> {
  const { data, error } = await db()
    .from('signups')
    .select('mic_allowed, cam_blocked')
    .eq('meeting_id', meetingId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Makes LiveKit match what is stored, whatever token the person came in with. */
export async function applyPermissions(meeting: Meeting, userId: string) {
  const seat = await seatOf(meeting.id, userId);
  await ignoreGone(rooms().updateParticipant(meeting.id, userId, { permission: permission(meeting, userId, seat) }));
}

/** A locked room takes back only those who were in it before. Asked for the token, and again on arrival: a token can be older than the lock. */
export async function lockedOut(meeting: Meeting, userId: string) {
  if (!meeting.locked || userId === meeting.tutor_id) return false;
  // any trace will do, even a leave whose join message was lost: they were inside
  const { data, error } = await db().from('attendance').select('user_id').eq('meeting_id', meeting.id).eq('user_id', userId).limit(1);
  if (error) throw error;
  if (data.length) return false;
  // they did come: close_meeting reads this, so a seat from a request brings no flag
  if (meeting.requested) await log({ action: 'room.shut_out', subjectId: userId, meetingId: meeting.id });
  return true;
}

async function mayJoin(user: Profile, meeting: Meeting) {
  if (!user.isActive) throw new AppError('Your account is deactivated');
  if (meeting.status === 'ended' || meeting.status === 'cancelled') throw new AppError('This class is closed');
  const start = Date.parse(meeting.starts_at);
  if (Date.now() < roomOpensAt(meeting.starts_at)) throw new AppError('The room opens 10 minutes before the start');
  if (Date.now() >= start + RULES.maxMinutes * 60_000) throw new AppError('This class is closed');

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
  if (block.data) throw new AppError("You cannot join this tutor's classes");
  if (signup.data?.status !== 'joined') throw new AppError('You are not signed up for this class');
  if (await lockedOut(meeting, user.id)) throw new AppError('The tutor has locked this room');
}

export async function joinToken(user: Profile, meetingId: string): Promise<string> {
  const meeting = await getMeeting(meetingId);
  if (!meeting) throw new AppError('This class does not exist');
  await mayJoin(user, meeting);
  // departureTimeout: a short network drop must not finish the room
  await rooms().createRoom({ name: meeting.id, maxParticipants: 8, emptyTimeout: 600, departureTimeout: 300 });
  const token = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
    identity: user.id,
    name: user.fullName,
    ttl: '10m',
  });
  token.addGrant({ roomJoin: true, room: meeting.id, ...permission(meeting, user.id, await seatOf(meeting.id, user.id)) });
  return token.toJwt();
}
