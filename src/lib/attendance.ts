import 'server-only';
import type { WebhookEvent } from 'livekit-server-sdk';
import { isUsable } from './usable';
import { db } from './db';
import { ignoreGone, removeFromRoom } from './livekit';
import { getMeeting, goLive, type Meeting } from './meetings';
import { endMeeting, ranLongEnough } from './points';
import { applyPermissions, lockedOut } from './room-access';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso = (ms: number) => new Date(ms).toISOString();

async function allowed(meeting: Meeting, userId: string) {
  if (meeting.status === 'ended' || meeting.status === 'cancelled') return false;
  const person = await db().from('profiles').select('is_active, blocked_until, tutor_status').eq('id', userId).maybeSingle();
  if (person.error) throw person.error;
  if (!person.data || !isUsable(person.data)) return false;
  if (userId === meeting.tutor_id) return person.data.tutor_status === 'approved';
  const [signup, block] = await Promise.all([
    db().from('signups').select('status').eq('meeting_id', meeting.id).eq('user_id', userId).maybeSingle(),
    db().from('blocks').select('student_id').eq('tutor_id', meeting.tutor_id).eq('student_id', userId).maybeSingle(),
  ]);
  if (signup.error) throw signup.error;
  if (block.error) throw block.error;
  return signup.data?.status === 'joined' && !block.data;
}

/** An empty room is only final once the planned time is over or the tutor was there long enough. Otherwise a lost connection may have emptied it, and people can come back. */
async function roomFinished(event: WebhookEvent) {
  const meeting = await getMeeting(event.room?.name ?? '');
  if (!meeting || meeting.status !== 'live') return;
  const endedAt = Number(event.createdAt) * 1000;
  const planned = Date.parse(meeting.starts_at) + meeting.length_min * 60_000;
  if (endedAt >= planned || (await ranLongEnough(meeting, endedAt))) await endMeeting(meeting.id, endedAt);
}

/** Safe to receive twice or out of order: one row per connection, filled in from either event. */
export async function handleEvent(event: WebhookEvent): Promise<void> {
  const joining = event.event === 'participant_joined';
  const leaving = event.event === 'participant_left' || event.event === 'participant_connection_aborted';
  if (event.event === 'room_finished') return roomFinished(event);
  const person = event.participant;
  if ((!joining && !leaving) || !person || !uuid.test(person.identity)) return;
  const meeting = await getMeeting(event.room?.name ?? '');
  if (!meeting) return;

  // LiveKit's times, never ours: a webhook may arrive late
  const joinedMs = Number(person.joinedAtMs) || Number(person.joinedAt) * 1000;
  const row = {
    participant_sid: person.sid,
    meeting_id: meeting.id,
    user_id: person.identity,
    ...(joinedMs ? { joined_at: iso(joinedMs) } : {}),
    ...(leaving ? { left_at: iso(Number(event.createdAt) * 1000) } : {}),
  };

  if (!(await allowed(meeting, person.identity)) || (joining && (await lockedOut(meeting, person.identity)))) {
    // someone using a token they should no longer have: throw them out again and count nothing new
    if (joining) await ignoreGone(removeFromRoom(meeting.id, person.identity));
    else {
      const { error } = await db().from('attendance').update({ left_at: row.left_at }).eq('participant_sid', person.sid);
      if (error) throw error;
    }
    return;
  }

  const { error } = await db().from('attendance').upsert(row, { onConflict: 'participant_sid' });
  if (error) throw error;
  // an old token may still grant a microphone the tutor has since taken away
  if (joining && person.identity !== meeting.tutor_id) await applyPermissions(meeting, person.identity);
  if (joining && person.identity === meeting.tutor_id) await goLive(meeting.id);
}
