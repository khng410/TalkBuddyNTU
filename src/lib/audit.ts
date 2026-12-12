import 'server-only';
import { loadProfile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';

export type Entry = {
  actorId?: string | null;
  action: string;
  subjectId?: string;
  meetingId?: string;
  old?: unknown;
  new?: unknown;
  reason?: string;
  ownerOnly?: boolean;
};

/** Never pass codes, tokens, keys or message text. */
export async function log(e: Entry) {
  await rpc('log_event', {
    p_actor: e.actorId ?? null,
    p_action: e.action,
    p_subject: e.subjectId ?? null,
    p_meeting: e.meetingId ?? null,
    p_old: e.old ?? null,
    p_new: e.new ?? null,
    p_reason: e.reason ?? null,
    p_owner_only: e.ownerOnly ?? false,
  });
}

export type Filter = { personId?: string; meetingId?: string; from?: Date; to?: Date };

export async function searchLog(viewerId: string, filter: Filter) {
  const viewer = await loadProfile(viewerId);
  if (viewer.adminLevel === 'none' || !viewer.isActive) throw new AppError('Only an admin can do this');
  let query = db().from('audit').select('*').order('id', { ascending: false }).limit(500);
  // ponytail: newest 500 matches; narrow by date to see older ones
  if (viewer.adminLevel !== 'owner') query = query.eq('owner_only', false);
  if (filter.personId) query = query.or(`actor_id.eq.${filter.personId},subject_id.eq.${filter.personId}`);
  if (filter.meetingId) query = query.eq('meeting_id', filter.meetingId);
  if (filter.from) query = query.gte('at', filter.from.toISOString());
  if (filter.to) query = query.lt('at', filter.to.toISOString());
  const { data, error } = await query;
  if (error) throw error;
  return data as {
    id: number;
    at: string;
    actor_id: string | null;
    action: string;
    subject_id: string | null;
    meeting_id: string | null;
    old: unknown;
    new: unknown;
    reason: string | null;
  }[];
}

export async function namesOf(ids: (string | null)[]) {
  const wanted = [...new Set(ids.filter((id): id is string => !!id))];
  const { data, error } = await db().from('profiles').select('id, full_name').in('id', wanted);
  if (error) throw error;
  return Object.fromEntries(data.map((p) => [p.id, p.full_name as string]));
}
