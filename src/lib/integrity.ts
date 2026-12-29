import 'server-only';
import { log } from './audit';
import { db, rpc } from './db';
import { AppError } from './errors';
import { assertAdmin, removeFromOpenRooms } from './users';

const MAX_FILES = 3;
const MAX_BYTES = 5 * 1024 * 1024;
const bucket = () => db().storage.from('evidence');

/** By content, not by name or by what the browser claims. */
function isImageOrPdf(b: Uint8Array) {
  const text = Buffer.from(b.subarray(0, 12)).toString('latin1');
  return (
    text.startsWith('\x89PNG\r\n\x1a\n') ||
    text.startsWith('\xff\xd8\xff') ||
    text.startsWith('%PDF') ||
    (text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP')
  );
}

/** Where the browser may put its files. Uploading straight to storage keeps them out of the server's request limit. */
export async function uploadSlots(userId: string, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_FILES) throw new AppError('Attach up to 3 files');
  return Promise.all(
    Array.from({ length: count }, async () => {
      const path = `pending/${userId}/${crypto.randomUUID()}`;
      const { data, error } = await bucket().createSignedUploadUrl(path);
      if (error) throw error;
      return { path, url: data.signedUrl };
    }),
  );
}

async function checkFile(userId: string, path: string) {
  if (!path.startsWith(`pending/${userId}/`) || path.includes('..')) throw new AppError('That upload is not yours');
  const { data, error } = await bucket().download(path);
  if (error) throw new AppError('An upload did not arrive. Try again.');
  if (data.size > MAX_BYTES || !isImageOrPdf(new Uint8Array(await data.slice(0, 12).arrayBuffer()))) {
    await bucket().remove([path]);
    throw new AppError('Evidence must be an image or PDF of up to 5 MB');
  }
}

export async function fileReport(
  userId: string,
  meetingId: string,
  accusedId: string,
  reason: string,
  evidence: { paths?: string[]; chatIds?: number[] },
) {
  const paths = [...new Set(evidence.paths ?? [])];
  const chatIds = [...new Set(evidence.chatIds ?? [])].slice(0, 20);
  if (paths.length > MAX_FILES) throw new AppError('Attach up to 3 files');
  for (const path of paths) await checkFile(userId, path);
  const id = crypto.randomUUID();
  await rpc('file_report', {
    p_reporter: userId,
    p_id: id,
    p_meeting: meetingId,
    p_accused: accusedId,
    p_reason: reason,
    p_paths: paths,
    p_chat: chatIds,
  });
  return id;
}

async function involved(adminId: string, reportId: string) {
  return rpc<boolean>('case_involves', { p_actor: adminId, p_report: reportId });
}

export async function evidenceFor(adminId: string, reportId: string) {
  await assertAdmin(adminId);
  if (await involved(adminId, reportId)) throw new AppError('You cannot open a case about yourself or your class');
  await log({ actorId: adminId, action: 'view.evidence', new: { report: reportId } });
  const { data, error } = await db().from('evidence').select('path, chat(at, text, profiles(full_name))').eq('report_id', reportId);
  if (error) throw error;
  const rows = data as unknown as { path: string | null; chat: { at: string; text: string; profiles: { full_name: string } } | null }[];
  const files = await Promise.all(
    rows
      .filter((r) => r.path)
      .map(async (r) => {
        const signed = await bucket().createSignedUrl(r.path!, 300);
        if (signed.error) throw signed.error;
        return signed.data.signedUrl;
      }),
  );
  const chat = rows.flatMap((r) => (r.chat ? [{ at: r.chat.at, text: r.chat.text, name: r.chat.profiles.full_name }] : []));
  return { files, chat };
}

type Case = {
  id: string;
  meeting_id: string;
  reason: string;
  status: 'open' | 'resolved' | 'confirmed';
  created_at: string;
  accused_id: string;
  reporter: { full_name: string };
  accused: { full_name: string; blocked_until: string | null };
  meetings: { topic: string };
  warnings: {
    id: string;
    reason: string;
    removed_at: string | null;
    appeals: { id: string; text: string; upheld: boolean | null; decision_reason: string | null } | null;
  }[];
};

/** Every case this admin is not part of, open ones first. */
export async function listCases(adminId: string) {
  await assertAdmin(adminId);
  await log({ actorId: adminId, action: 'view.cases' });
  const columns = `id, meeting_id, reason, status, created_at, accused_id,
    reporter:profiles!reports_reporter_id_fkey(full_name), accused:profiles!reports_accused_id_fkey(full_name, blocked_until),
    meetings(topic), warnings(id, reason, removed_at, appeals(id, text, upheld, decision_reason))`;
  // whatever waits for an admin is always listed, however old; of the rest, the newest 200
  const parts = await Promise.all([
    db().from('reports').select(columns).eq('status', 'open').order('created_at', { ascending: false }),
    db().from('reports').select(`${columns}, pending:warnings!inner(appeals!inner(id))`).is('pending.appeals.upheld', null).order('created_at', { ascending: false }),
    db().from('reports').select(columns).order('created_at', { ascending: false }).limit(200),
  ]);
  const found = new Map<string, Case>();
  for (const { data, error } of parts) {
    if (error) throw error;
    for (const c of data as unknown as Case[]) found.set(c.id, c);
  }
  const cases = [...found.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const mine = await Promise.all(cases.map((c) => involved(adminId, c.id)));
  const waiting = (c: Case) => (c.status === 'open' || c.warnings.some((w) => w.appeals && w.appeals.upheld === null) ? 0 : 1);
  return cases.filter((_, i) => !mine[i]).sort((a, b) => waiting(a) - waiting(b));
}

export async function confirmCheating(adminId: string, reportId: string, reason: string) {
  const blocked = await rpc<string | null>('confirm_cheating', { p_actor: adminId, p_report: reportId, p_reason: reason });
  if (blocked) await removeFromOpenRooms(blocked);
}

export const dismissReport = (adminId: string, reportId: string) => rpc<void>('resolve_report', { p_actor: adminId, p_report: reportId });

export const appeal = (userId: string, warningId: string, text: string) =>
  rpc<void>('appeal_warning', { p_user: userId, p_warning: warningId, p_text: text });

export const decideAppeal = (adminId: string, appealId: string, upheld: boolean, reason: string) =>
  rpc<void>('decide_appeal', { p_actor: adminId, p_appeal: appealId, p_upheld: upheld, p_reason: reason });

export const liftBlock = (ownerId: string, userId: string, reason: string) =>
  rpc<void>('lift_block', { p_actor: ownerId, p_user: userId, p_reason: reason });

/** The person's own warning, for the appeal page. */
export async function myWarning(userId: string, warningId: string) {
  const { data, error } = await db()
    .from('warnings')
    .select('reason, created_at, removed_at, appeals(text, upheld, decision_reason)')
    .eq('id', warningId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as {
    reason: string;
    created_at: string;
    removed_at: string | null;
    appeals: { text: string; upheld: boolean | null; decision_reason: string | null } | null;
  } | null;
}

/** Evidence goes a year after its report; uploads never attached to a report go after a day. */
export async function purgeEvidence(now: Date) {
  const before = new Date(now);
  before.setFullYear(before.getFullYear() - 1);
  const old = await db().from('evidence').select('id, path, reports!inner(created_at)').lt('reports.created_at', before.toISOString());
  if (old.error) throw old.error;
  const paths = old.data.flatMap((e) => (e.path ? [e.path as string] : []));
  if (paths.length) await bucket().remove(paths);
  if (old.data.length) {
    const gone = await db().from('evidence').delete().in('id', old.data.map((e) => e.id));
    if (gone.error) throw gone.error;
  }

  // ponytail: one page of 100 people and 100 files each per day; page through if uploads are ever abandoned faster
  for (const folder of (await bucket().list('pending')).data ?? []) {
    const files = (await bucket().list(`pending/${folder.name}`)).data ?? [];
    const old = files.filter((f) => Date.parse(f.created_at!) < now.getTime() - 86_400_000).map((f) => `pending/${folder.name}/${f.name}`);
    if (!old.length) continue;
    // asked for one person at a time: an answer holds at most 1000 rows, and a file missing from it would be deleted
    const attached = await db().from('evidence').select('path').like('path', `pending/${folder.name}/%`);
    if (attached.error) throw attached.error;
    const keep = new Set(attached.data.map((e) => e.path));
    const stale = old.filter((path) => !keep.has(path));
    if (stale.length) await bucket().remove(stale);
  }
}

/** The person's own warnings, newest first, for the list that leads to each appeal page. */
export async function myWarnings(userId: string) {
  const { data, error } = await db()
    .from('warnings')
    .select('id, reason, created_at, removed_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as { id: string; reason: string; created_at: string; removed_at: string | null }[];
}
