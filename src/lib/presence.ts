import 'server-only';
import { db } from './db';
import { listInRoom } from './livekit';
import { goLive } from './meetings';
import type { Interval } from './settle';

type Row = { joined_at: string | null; left_at: string | null };

/** The one rule for "came to class": the video server saw them arrive. A row with only a leave does not count. suspicious.ts asks the same in its one big query. */
function visits<K extends string>(rows: (Row & Record<K, string>)[], key: K) {
  const found: Record<string, Interval[]> = {};
  for (const row of rows) {
    if (!row.joined_at) continue;
    (found[row[key]] ??= []).push({ joinedAt: Date.parse(row.joined_at), leftAt: row.left_at ? Date.parse(row.left_at) : null });
  }
  return found;
}

/** Everyone who came to one class, and when they were there. */
export async function attendanceOf(meetingId: string) {
  const { data, error } = await db().from('attendance').select('user_id, joined_at, left_at').eq('meeting_id', meetingId);
  if (error) throw error;
  return visits(data, 'user_id');
}

/** Every class one person came to, and when they were there. */
export async function classesOf(userId: string) {
  // newest first: an answer holds at most 1000 rows, so the oldest would be the ones left out
  const { data, error } = await db().from('attendance').select('meeting_id, joined_at, left_at').eq('user_id', userId).order('joined_at', { ascending: false, nullsFirst: false });
  if (error) throw error;
  return visits(data, 'meeting_id');
}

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
