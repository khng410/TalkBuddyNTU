import 'server-only';
import type { Filter } from '@/lib/audit';
import { db } from '@/lib/db';
import { parseVN } from '@/lib/time';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const day = (value: string | undefined, end = false) =>
  value ? new Date(parseVN(`${value}T00:00`).getTime() + (end ? 86_400_000 : 0)) : undefined;

/** The search form's values as a filter, or null when the email matches nobody. */
export async function readFilter(p: { email?: string; meeting?: string; case?: string; from?: string; to?: string }): Promise<Filter | null> {
  let personId: string | undefined;
  if (p.email) {
    const person = await db().from('profiles').select('id').eq('email', p.email.trim().toLowerCase()).maybeSingle();
    if (person.error) throw person.error;
    if (!person.data) return null;
    personId = person.data.id;
  }
  return {
    personId,
    meetingId: p.meeting && uuid.test(p.meeting) ? p.meeting : undefined,
    caseId: p.case && uuid.test(p.case) ? p.case : undefined,
    from: day(p.from),
    to: day(p.to, true),
  };
}
