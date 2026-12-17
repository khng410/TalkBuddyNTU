import 'server-only';
import { loadProfile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';
import { readable } from './photo';
import { LANGUAGES, LEVELS, YEARS } from './tutor-options';
import { assertAdmin } from './users';

export type ApplicationInput = {
  major: string;
  year: string;
  languages: { language: string; level: string }[];
  certificate: string;
  why: string;
  agreed: boolean;
};

export type Application = Omit<ApplicationInput, 'agreed'> & { hasPhoto: boolean; submittedAt: string; declineReason: string | null };

// a form sends a line break as two characters, the text box counts it as one
const typed = (text: string) => text.replace(/\r\n/g, '\n').trim();

/** The ticked languages. One filled in but not ticked is refused, so it is never silently left out. */
export function pickedLanguages(form: FormData) {
  const field = (name: string) => String(form.get(name) ?? '').trim();
  const ticked = form.getAll('language').map(String);
  for (const l of [...LANGUAGES, 'Other']) {
    if (!ticked.includes(l) && (field(`level-${l}`) || (l === 'Other' && field('otherLanguage'))))
      throw new AppError(`Tick “${l}” to include it, or clear what you chose there`);
  }
  return ticked.map((l) => ({ language: l === 'Other' ? field('otherLanguage') : l, level: field(`level-${l}`) }));
}

export async function submitApplication(userId: string, input: ApplicationInput, photo?: Buffer) {
  const major = input.major.trim();
  const certificate = input.certificate.trim();
  const why = typed(input.why);
  const languages = input.languages.map((l) => ({ language: l.language.trim(), level: l.level }));
  if (!major || major.length > 120) throw new AppError('Write your major or faculty, up to 120 characters');
  if (!YEARS.includes(input.year)) throw new AppError('Choose your year, or lecturer');
  if (!languages.length || languages.some((l) => !l.language || l.language.length > 40))
    throw new AppError('Choose at least one language. For “Other”, write its name (up to 40 characters)');
  const unlevelled = languages.find((l) => !LEVELS.includes(l.level));
  if (unlevelled) throw new AppError(`Choose your level in ${unlevelled.language}`);
  if (certificate.length > 200) throw new AppError('Keep the certificate and score under 200 characters');
  if (!why || why.length > 1000) throw new AppError('Say why you want to tutor, in up to 1,000 characters');
  if (!input.agreed) throw new AppError('Agree to the tutor rules to apply');
  await rpc<void>('apply_as_tutor', {
    p_user: userId,
    p_major: major,
    p_year: input.year,
    p_languages: languages,
    p_certificate: certificate,
    p_why: why,
    p_photo: photo ? (await readable(photo)).toString('base64') : null,
  });
}

// the photo itself is left out: it can be megabytes, and the pages only need to know whether there is one
const COLUMNS = 'major, year, languages, certificate, why, submitted_at, decline_reason';

type Row = {
  major: string; year: string; languages: Application['languages']; certificate: string; why: string;
  submitted_at: string; decline_reason: string | null;
};

const fromRow = ({ submitted_at, decline_reason, ...rest }: Row, hasPhoto: boolean): Application => ({
  ...rest,
  hasPhoto,
  submittedAt: submitted_at,
  declineReason: decline_reason,
});

/** Who holds a photo. Photos are deleted when an application is decided, so these are the ones still waiting. */
async function withPhoto() {
  const { data, error } = await db().from('tutor_applications').select('user_id').not('photo', 'is', null);
  if (error) throw error;
  return new Set(data.map((r) => r.user_id as string));
}

export async function applicationOf(userId: string) {
  const { data, error } = await db().from('tutor_applications').select(COLUMNS).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: photo, error: photoError } = await db().from('tutor_applications').select('user_id').eq('user_id', userId).not('photo', 'is', null).maybeSingle();
  if (photoError) throw photoError;
  return fromRow(data as Row, photo !== null);
}

/** The certificate photo, for its owner and admins only. */
export async function tutorPhoto(viewerId: string, userId: string) {
  if (viewerId !== userId) {
    const viewer = await loadProfile(viewerId);
    if (viewer.adminLevel === 'none' || !viewer.isActive) return null;
  }
  const { data, error } = await db().from('tutor_applications').select('photo').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data?.photo ?? null;
}

export const approveTutor = (adminId: string, userId: string) => rpc<void>('approve_tutor', { p_actor: adminId, p_target: userId });

export async function declineTutor(adminId: string, userId: string, reason: string) {
  const why = typed(reason);
  if (!why || why.length > 500) throw new AppError('Give a reason, up to 500 characters');
  await rpc<void>('decline_tutor', { p_actor: adminId, p_target: userId, p_reason: why });
}

/** Who is waiting, the longest first; those who applied before there was a form come last. Deactivated accounts are left out. */
export async function listApplications(adminId: string) {
  await assertAdmin(adminId);
  const [people, photos] = await Promise.all([
    db().from('profiles').select(`id, full_name, email, tutor_applications(${COLUMNS})`).eq('tutor_status', 'pending').eq('is_active', true).order('full_name'),
    withPhoto(),
  ]);
  if (people.error) throw people.error;
  type Person = { id: string; full_name: string; email: string; tutor_applications: Row | null };
  return (people.data as unknown as Person[])
    .map((p) => ({
      userId: p.id,
      name: p.full_name,
      email: p.email,
      details: p.tutor_applications ? fromRow(p.tutor_applications, photos.has(p.id)) : null,
    }))
    .sort((a, b) => Date.parse(a.details?.submittedAt ?? '9999-01-01') - Date.parse(b.details?.submittedAt ?? '9999-01-01'));
}
