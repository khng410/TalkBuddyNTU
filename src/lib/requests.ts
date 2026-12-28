import 'server-only';
import { loadProfile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';
import { classDetails, classFacts } from './meetings';
import { HOST_HOURS } from './request-rules';

export type RequestInput = { language: string; level: string; topic: string; startsAt: Date; tutorId: string | null };

export type ClassRequest = {
  id: string;
  language: string;
  level: string;
  topic: string;
  starts_at: string;
  asked_by: string | null;
  wanted_tutor: string | null;
  meeting_id: string | null;
  /** user ids; pages show only how many */
  people: string[];
  tutorName: string | null;
  askerName: string | null;
};

const uuid = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
/** An address can hold anything; the database only takes a real id. */
const real = (id: string) => {
  if (!uuid.test(id)) throw new AppError('This request is gone');
  return id;
};

const COLUMNS =
  'id, language, level, topic, starts_at, asked_by, wanted_tutor, meeting_id, request_people(user_id), tutor:profiles!class_requests_wanted_tutor_fkey(full_name), asker:profiles!class_requests_asked_by_fkey(full_name)';

type Row = Omit<ClassRequest, 'people' | 'tutorName' | 'askerName'> & {
  request_people: { user_id: string }[];
  tutor: { full_name: string } | null;
  asker: { full_name: string } | null;
};
const shape = ({ request_people, tutor, asker, ...rest }: Row): ClassRequest => ({
  ...rest,
  people: request_people.map((p) => p.user_id),
  tutorName: tutor?.full_name ?? null,
  askerName: asker?.full_name ?? null,
});

/** The first start a tutor can still take: hosting closes 12 hours before. */
const openFrom = () => new Date(Date.now() + HOST_HOURS * 3_600_000).toISOString();

export const isOpen = (r: ClassRequest) => !r.meeting_id && Date.parse(r.starts_at) > Date.now() + HOST_HOURS * 3_600_000;

/** Requests a tutor can still take: those naming you first, then the soonest. */
export async function listRequests(userId: string) {
  const { data, error } = await db().from('class_requests').select(COLUMNS).is('meeting_id', null).gt('starts_at', openFrom()).order('starts_at').limit(100);
  if (error) throw error;
  const all = (data as unknown as Row[]).map(shape);
  return [...all.filter((r) => r.wanted_tutor === userId), ...all.filter((r) => r.wanted_tutor !== userId)];
}

export async function countRequests() {
  const { count, error } = await db().from('class_requests').select('id', { count: 'exact', head: true }).is('meeting_id', null).gt('starts_at', openFrom());
  if (error) throw error;
  return count ?? 0;
}

/** Requests this person was in that no tutor took, for 7 days after the time asked for. */
export async function missedRequests(userId: string) {
  const { data, error } = await db()
    .from('class_requests')
    .select('id, topic, starts_at, request_people!inner(user_id)')
    .eq('request_people.user_id', userId)
    .is('meeting_id', null)
    .lte('starts_at', openFrom())
    .gt('starts_at', new Date(Date.now() - 7 * 86_400_000).toISOString())
    .order('starts_at', { ascending: false });
  if (error) throw error;
  return data as { id: string; topic: string; starts_at: string }[];
}

export async function getRequest(id: string) {
  if (!uuid.test(id)) return null;
  const { data, error } = await db().from('class_requests').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? shape(data as unknown as Row) : null;
}

/** Tutors this person may name: approved, in use, not themselves, and not one who blocked them. */
export async function askableTutors(userId: string) {
  const [tutors, blocks] = await Promise.all([
    db().from('profiles').select('id, full_name, blocked_until').eq('tutor_status', 'approved').eq('is_active', true).neq('id', userId).order('full_name'),
    db().from('blocks').select('tutor_id').eq('student_id', userId),
  ]);
  if (tutors.error ?? blocks.error) throw tutors.error ?? blocks.error;
  const blockedBy = new Set(blocks.data!.map((b) => b.tutor_id));
  return tutors.data!
    .filter((t) => !blockedBy.has(t.id) && !(t.blocked_until && Date.parse(t.blocked_until) > Date.now()))
    .map((t) => ({ id: t.id as string, name: t.full_name as string }));
}

export async function askClass(userId: string, input: RequestInput) {
  const { topic, language, level, starts_at } = classFacts(input);
  if (input.tutorId && !uuid.test(input.tutorId)) throw new AppError('Choose a tutor from the list, or any tutor');
  return rpc<string>('ask_class', { p_user: userId, p_language: language, p_level: level, p_topic: topic, p_starts_at: starts_at, p_tutor: input.tutorId });
}

export const joinRequest = async (userId: string, id: string) => rpc<void>('join_request', { p_user: userId, p_request: real(id) });
export const leaveRequest = async (userId: string, id: string) => rpc<void>('leave_request', { p_user: userId, p_request: real(id) });
export const removeRequest = async (adminId: string, id: string) => rpc<void>('remove_request', { p_actor: adminId, p_request: real(id) });

/** Makes the class, books everyone waiting and tells them. The agreed facts come from the request, never from the form. */
export async function hostRequest(tutorId: string, id: string, input: { about?: string; lengthMin: number; seats: number; questions?: string }) {
  const tutor = await loadProfile(tutorId);
  if (tutor.tutorStatus !== 'approved' || !tutor.isActive) throw new AppError('Only an approved tutor can do this');
  const { about, length_min, seats, questions } = classDetails(input);
  const meeting = await rpc<string>('host_request', { p_tutor: tutorId, p_request: real(id), p_about: about, p_length: length_min, p_seats: seats });
  if (questions?.length) {
    const { error } = await db().from('meetings').update({ questions }).eq('id', meeting);
    // the class is made and everyone is booked, so this must not look like a failure; the tutor can add them on the class page
    if (error) console.error('questions of a hosted request not saved', meeting, error);
  }
  return meeting;
}
