import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { GET } from '@/app/auth/callback/route';
import { signInWithGoogle } from '@/app/login/actions';
import { currentUserId, supabaseSession } from '@/lib/session';
import { signedIn } from '@/lib/web';
import { createUser, resetDb, sql } from './helpers';

vi.mock('@/lib/session', () => ({ currentUserId: vi.fn(), supabaseSession: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

vi.mock('next/headers', () => ({ headers: async () => new Headers({ origin: 'http://127.0.0.1:3000' }) }));

const exchange = vi.fn();
const signOut = vi.fn(async () => ({ error: null }));
const visit = (query: string) => GET(new Request(`http://127.0.0.1:3000/auth/callback?${query}`));
const to = (message: string) => `redirect /login?error=${encodeURIComponent(message)}`;
const google = (id: string, data: Record<string, string>) =>
  exchange.mockResolvedValueOnce({
    error: null,
    data: { user: { id, user_metadata: { full_name: 'Typed By User' }, identities: [{ provider: 'google', identity_data: data }] } },
  });
const nameOf = async (id: string) => (await sql('select full_name from profiles where id = $1', [id]))[0].full_name;
const logins = () => sql(`select action, actor_id, reason from audit where action like 'login.%' order by id`);

describe('Google callback', () => {
  beforeAll(resetDb);
  beforeEach(async () => {
    vi.clearAllMocks();
    exchange.mockReset();
    await sql('truncate public.audit');
    vi.mocked(supabaseSession).mockResolvedValue({ auth: { exchangeCodeForSession: exchange, signOut } } as never);
  });

  test("takes Google's name at every sign-in, not the editable one", async () => {
    const user = await createUser({ fullName: '' });
    for (const name of ['Nguyen Van A', '  Nguyễn  Văn A ']) {
      google(user.id, { full_name: name });
      await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    }
    expect(await nameOf(user.id)).toBe('Nguyễn Văn A');
    expect((await logins()).map((r) => [r.action, r.actor_id])).toEqual([['login.ok', user.id], ['login.ok', user.id]]);
  });

  test('uses `name` when there is no `full_name`, and cuts it at 80 characters', async () => {
    const user = await createUser();
    google(user.id, { name: 'a'.repeat(200) });
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await nameOf(user.id)).toBe('a'.repeat(80));
  });

  test('no name from Google: signed out, old name kept', async () => {
    const user = await createUser({ fullName: 'Lan Tran' });
    google(user.id, { full_name: '   ' });
    await expect(visit('code=abc')).rejects.toThrow(to('Your NTU Google account has no name. Contact NTU IT.'));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await nameOf(user.id)).toBe('Lan Tran');
  });

  test('a session without a Google identity is refused and logged against that person', async () => {
    const user = await createUser();
    exchange.mockResolvedValueOnce({ error: null, data: { user: { id: user.id, identities: [{ provider: 'email' }] } } });
    await expect(visit('code=abc')).rejects.toThrow(to('Use your @ntu.edu.vn Google account'));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await sql(`select action, subject_id from audit`)).toEqual([{ action: 'login.failed', subject_id: user.id }]);
  });

  test.each([
    ['error=access_denied', 'Sign-in was cancelled'],
    ['error=server_error&error_description=%3Dsecret', 'Use your @ntu.edu.vn Google account'],
  ])('%s: shown, but not logged, since anyone can type this address', async (query, message) => {
    await expect(visit(query)).rejects.toThrow(to(message));
    expect(await logins()).toEqual([]);
    expect(exchange).not.toHaveBeenCalled();
  });

  test('a used or made-up code signs nobody out and logs nothing', async () => {
    exchange.mockResolvedValueOnce({ error: { message: 'used' }, data: { user: null } });
    await expect(visit('code=abc')).rejects.toThrow(to('Sign-in did not finish. Try again.'));
    expect(signOut).not.toHaveBeenCalled();
    expect(await logins()).toEqual([]);
  });

  test('a bare visit logs nothing', async () => {
    await expect(visit('')).rejects.toThrow(/^redirect \/login$/);
    expect(await logins()).toEqual([]);
  });
});

test('sends the person to Google and back to this site', async () => {
  const signInWithOAuth = vi.fn(async () => ({ error: null, data: { url: 'https://accounts.google.test/x' } }));
  vi.mocked(supabaseSession).mockResolvedValue({ auth: { signInWithOAuth } } as never);
  await expect(signInWithGoogle()).rejects.toThrow('redirect https://accounts.google.test/x');
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'http://127.0.0.1:3000/auth/callback', queryParams: { prompt: 'select_account', hd: 'ntu.edu.vn' } },
  });
});

test('an account with no name is sent to sign in with Google', async () => {
  const user = await createUser({ fullName: '' });
  vi.mocked(currentUserId).mockResolvedValue(user.id);
  await expect(signedIn()).rejects.toThrow(to('Sign in with your NTU Google account'));
});
