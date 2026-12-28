/** Cookie that carries a class page through Google sign-in. */
export const NEXT_COOKIE = 'next';

const PAGE = /^\/meetings\/(requests|requests\/new|(requests\/)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** The only places a sign-in may send someone back to: a class page, the class requests, Talk with Gió, or the settings that reminder emails link to. Anything else is null, so the caller falls back to `/`. */
export function classPath(value: unknown): string | null {
  if (value === '/settings' || value === '/speak') return value;
  return typeof value === 'string' && PAGE.test(value) ? value.toLowerCase() : null;
}
