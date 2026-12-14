import 'server-only';
import { redirect } from 'next/navigation';
import { loadProfile } from '@/lib/auth';
import { currentUserId } from '@/lib/session';

/** Not behind signedIn(): a blocked person must still be able to read their warnings and appeal. */
export async function appellant() {
  const id = await currentUserId();
  if (!id) redirect('/login');
  return loadProfile(id);
}
