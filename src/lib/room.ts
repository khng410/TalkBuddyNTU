import 'server-only';
import { db } from './db';
import { AppError } from './errors';
import { getMeeting, listSignups } from './meetings';

async function setHand(userId: string, meetingId: string, at: string | null) {
  const { data, error } = await db()
    .from('signups')
    .update({ hand_raised_at: at })
    .eq('meeting_id', meetingId)
    .eq('user_id', userId)
    .eq('status', 'joined')
    .select('user_id');
  if (error) throw error;
  if (!data.length) throw new AppError('You are not in this class');
}

export const raiseHand = (userId: string, meetingId: string) => setHand(userId, meetingId, new Date().toISOString());
export const lowerHand = (userId: string, meetingId: string) => setHand(userId, meetingId, null);

export type RoomState =
  | { host: true; students: { id: string; name: string; handRaisedAt: string | null; micAllowed: boolean; camBlocked: boolean }[]; removed: { id: string; name: string }[] }
  | { host: false; handRaised: boolean; micAllowed: boolean; camBlocked: boolean };

/** What the room page shows: everyone to the tutor, only your own seat to a student. */
export async function roomState(userId: string, meetingId: string): Promise<RoomState> {
  const meeting = await getMeeting(meetingId);
  const signups = await listSignups(meetingId);
  const joined = signups.filter((s) => s.status === 'joined');
  if (meeting?.tutor_id === userId) {
    const students = joined.map((s) => ({
      id: s.user_id,
      name: s.profiles.full_name,
      handRaisedAt: s.hand_raised_at,
      micAllowed: s.mic_allowed,
      camBlocked: s.cam_blocked,
    }));
    // raised hands first, longest waiting at the top
    students.sort((a, b) => (a.handRaisedAt ?? '9').localeCompare(b.handRaisedAt ?? '9') || a.name.localeCompare(b.name));
    const removed = signups.filter((s) => s.status === 'removed').map((s) => ({ id: s.user_id, name: s.profiles.full_name }));
    return { host: true, students, removed };
  }
  const mine = joined.find((s) => s.user_id === userId);
  if (!mine) throw new AppError('You are not in this class');
  return { host: false, handRaised: !!mine.hand_raised_at, micAllowed: mine.mic_allowed, camBlocked: mine.cam_blocked };
}
