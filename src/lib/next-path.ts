/** Cookie that carries a class page through Google sign-in. */
export const NEXT_COOKIE = 'next';

const CLASS = /^\/meetings\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The only places a sign-in may send someone back to: one class page, or the settings that reminder emails link to. Anything else is null, so the caller falls back to `/`. */
export function classPath(value: unknown): string | null {
  if (value === '/settings') return value;
  return typeof value === 'string' && CLASS.test(value) ? value.toLowerCase() : null;
}
