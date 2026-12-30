import 'server-only';
import { loadProfile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';
import { stampVN } from './time';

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

export type Filter = { personId?: string; meetingId?: string; caseId?: string; from?: Date; to?: Date };

export type LogRow = {
  id: number;
  at: string;
  actor_id: string | null;
  action: string;
  subject_id: string | null;
  meeting_id: string | null;
  case_id: string | null;
  old: unknown;
  new: unknown;
  reason: string | null;
};

async function viewerOf(id: string) {
  const viewer = await loadProfile(id);
  if (viewer.adminLevel === 'none' || !viewer.isActive) throw new AppError('Only an admin can do this');
  return viewer;
}

/** Newest first; `page` counts from 0. */
async function rows(owner: boolean, filter: Filter, page: number, size: number) {
  let query = db().from('audit').select('*').order('id', { ascending: false }).range(page * size, (page + 1) * size - 1);
  if (!owner) query = query.eq('owner_only', false);
  if (filter.personId) query = query.or(`actor_id.eq.${filter.personId},subject_id.eq.${filter.personId}`);
  if (filter.meetingId) query = query.eq('meeting_id', filter.meetingId);
  if (filter.caseId) query = query.eq('case_id', filter.caseId);
  if (filter.from) query = query.gte('at', filter.from.toISOString());
  if (filter.to) query = query.lt('at', filter.to.toISOString());
  const { data, error } = await query;
  if (error) throw error;
  return data as LogRow[];
}

export async function searchLog(viewerId: string, filter: Filter) {
  const viewer = await viewerOf(viewerId);
  // ponytail: newest 500 matches; narrow by date to see older ones
  const found = await rows(viewer.adminLevel === 'owner', filter, 0, 500);
  await log({ actorId: viewerId, action: 'view.log' });
  return found;
}

const COLUMNS = ['when (UTC+7)', 'actor', 'action', 'subject', 'meeting', 'case', 'old', 'new', 'reason'];

/** A spreadsheet runs cells that start like a formula, so those get a leading quote. */
function cell(value: unknown) {
  const text = value === null || value === undefined ? '' : typeof value === 'string' ? value : JSON.stringify(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Everything matching, as CSV. Owners only. */
export async function exportLog(ownerId: string, filter: Filter) {
  if ((await viewerOf(ownerId)).adminLevel !== 'owner') throw new AppError('Only an owner can do this');
  await log({ actorId: ownerId, action: 'log.export', ownerOnly: true });
  const lines = [COLUMNS.map(cell).join(',')];
  for (let page = 0; ; page++) {
    const batch = await rows(true, filter, page, 1000);
    for (const e of batch) {
      lines.push([stampVN(e.at), e.actor_id, e.action, e.subject_id, e.meeting_id, e.case_id, e.old, e.new, e.reason].map(cell).join(','));
    }
    if (batch.length < 1000) return lines.join('\n') + '\n';
  }
}

/** Removes entries older than a year, at most once a day. True when it ran. */
export const purgeLogs = (now: Date) => rpc<boolean>('purge_logs', { p_now: now.toISOString() });

/**
 * An action the site turned down. `where` is a path; its query string may hold an email, so it is dropped.
 * Someone signed out is not logged: a script could otherwise fill the database without an account.
 */
export async function logRefusal(actorId: string | null, where: string, message: string) {
  if (!actorId) return;
  await log({ actorId, action: 'refused', reason: `${where.split('?')[0]}: ${message}` });
}

export async function namesOf(ids: (string | null)[]) {
  const wanted = [...new Set(ids.filter((id): id is string => !!id))];
  const names: Record<string, string> = {};
  // a few at a time: hundreds of ids in the address of one read are too long for the server (a bulk item change logs that many)
  const parts = Array.from({ length: Math.ceil(wanted.length / 100) }, (_, n) => wanted.slice(n * 100, (n + 1) * 100));
  await Promise.all(
    parts.map(async (part) => {
      const { data, error } = await db().from('profiles').select('id, full_name').in('id', part);
      if (error) throw error;
      for (const p of data) names[p.id] = p.full_name as string;
    }),
  );
  return names;
}
