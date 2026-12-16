import 'server-only';
import { loadProfile } from './auth';
import { db, rpc } from './db';
import { AppError } from './errors';
import { readable } from './photo';
import { LEVELS, YEARS } from './tutor-options';

export type ApplicationInput = {
  major: string;
  year: string;
  languages: { language: string; level: string }[];
  certificate: string;
  why: string;
  agreed: boolean;
};

export type Application = Omit<ApplicationInput, 'agreed'> & { hasPhoto: boolean; submittedAt: string; declineReason: string | null };

export async function submitApplication(userId: string, input: ApplicationInput, photo?: Buffer) {
  const major = input.major.trim();
  const certificate = input.certificate.trim();
  const why = input.why.trim();
  const languages = input.languages.map((l) => ({ language: l.language.trim(), level: l.level }));
  if (!major || major.length > 120) throw new AppError('Write your major or faculty, up to 120 characters');
  if (!YEARS.includes(input.year)) throw new AppError('Choose your year, or lecturer');
  if (!languages.length || languages.some((l) => !l.language || l.language.length > 40))
    throw new AppError('Choose at least one language. For “Other”, write its name (up to 40 characters)');
  if (languages.some((l) => !LEVELS.includes(l.level))) throw new AppError('Choose your level for each language');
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

export const COLUMNS = 'major, year, languages, certificate, why, photo, submitted_at, decline_reason';

export type Row = {
  major: string; year: string; languages: Application['languages']; certificate: string; why: string;
  photo: string | null; submitted_at: string; decline_reason: string | null;
};

export const fromRow = ({ photo, submitted_at, decline_reason, ...rest }: Row): Application => ({
  ...rest,
  hasPhoto: photo !== null,
  submittedAt: submitted_at,
  declineReason: decline_reason,
});

export async function applicationOf(userId: string) {
  const { data, error } = await db().from('tutor_applications').select(COLUMNS).eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data as Row) : null;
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
