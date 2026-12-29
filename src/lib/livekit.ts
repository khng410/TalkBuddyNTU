import 'server-only';
import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk';
import { log } from './audit';
import type { Profile } from './auth';
import { db } from './db';
import { AppError } from './errors';
import { assertNotOver, getMeeting, goLive, ownMeeting, removeStudent, restoreStudent, type Meeting } from './meetings';
import { endMeeting } from './points';
import { roomOpensAt } from './room-clock';
import { RULES } from './settle';

export type HostAction =
  | { type: 'allowMic' | 'declineHand' | 'micOff' | 'cameraOff' | 'allowCamera' | 'remove' | 'restore'; userId: string }
  | { type: 'lock' | 'screenShare' | 'micAll' | 'cameraAll'; on: boolean }
  | { type: 'end' };

const rooms = () =>
  new RoomServiceClient(process.env.LIVEKIT_URL!.replace(/^ws/, 'http'), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);

/** LiveKit throws when the room or person is already gone; that is what we wanted anyway. */
export async function ignoreGone(call: Promise<unknown>) {
  await call.catch((e) => {
    if (e?.code !== 'not_found') throw e;
  });
}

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

/** A locked room takes back only those who were in it before. Asked for the token, and again on arrival: a token can be older than the lock. */
export async function lockedOut(meeting: Meeting, userId: string) {
  if (!meeting.locked || userId === meeting.tutor_id) return false;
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
  const service = rooms();
  await log({ actorId: tutorId, action: `room.${action.type}`, meetingId, subjectId: 'userId' in action ? action.userId : undefined, new: 'on' in action ? action.on : undefined });
  switch (action.type) {
    case 'remove':
      await removeStudent(tutorId, meetingId, action.userId);
      await ignoreGone(service.removeParticipant(meetingId, action.userId));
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

/** Writes down who the video server sees now, so a late webhook cannot make someone look absent. False when it cannot be asked. */
export async function recordPresent(meetingId: string, tutorId: string) {
  let present;
  try {
    present = await listInRoom(meetingId);
  } catch {
    return false;
  }
  // first, so that a failure here leaves no attendance behind and is tried again
  if (present.some((p) => p.identity === tutorId)) await goLive(meetingId);
  const signups = await db().from('signups').select('user_id').eq('meeting_id', meetingId).eq('status', 'joined');
  if (signups.error) throw signups.error;
  const members = new Set([tutorId, ...signups.data.map((s) => s.user_id)]);
  const rows = present
    .filter((p) => members.has(p.identity) && Number(p.joinedAt) > 0)
    .map((p) => ({ participant_sid: p.sid, meeting_id: meetingId, user_id: p.identity, joined_at: new Date(Number(p.joinedAt) * 1000).toISOString() }));
  if (rows.length) {
    const { error } = await db().from('attendance').upsert(rows, { onConflict: 'participant_sid', ignoreDuplicates: true });
    if (error) throw error;
  }
  return true;
}
