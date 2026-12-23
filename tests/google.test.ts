import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { GET } from '@/app/auth/callback/route';
import { GET as linked } from '@/app/auth/linked/route';
import { signInAsAlumni, signInWithGoogle } from '@/app/login/actions';
import { linkPersonal, unlinkPersonal } from '@/lib/accounts';
import { currentUserId, supabaseSession } from '@/lib/session';
import { signedIn } from '@/lib/web';
import { createUser, resetDb, sql } from './helpers';

vi.mock('@/lib/session', () => ({ currentUserId: vi.fn(), supabaseSession: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
  }),
}));

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ origin: 'http://127.0.0.1:3000' }),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

const exchange = vi.fn();
const signOut = vi.fn(async () => ({ error: null }));
const visit = (query: string) => GET(new Request(`http://127.0.0.1:3000/auth/callback?${query}`));
const WRONG = 'Use your @ntu.edu.vn Google account, or the personal one you linked in your settings';
const to = (message: string) => `redirect /login?error=${encodeURIComponent(message)}`;
type Who = { id: string; email: string };
const identity = (data: Record<string, string>, created_at: string, updated_at: string) => ({ provider: 'google', identity_data: data, created_at, updated_at });
const signsIn = (user: Who, identities: object[]) =>
  exchange.mockResolvedValueOnce({
    error: null,
    data: { user: { id: user.id, email: user.email, user_metadata: { full_name: 'Typed By User' }, identities } },
  });
const google = (user: Who, data: Record<string, string>) =>
  signsIn(user, [identity({ email: user.email, ...data }, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')]);
/** The NTU account plus a linked personal one; `used` is the one whose `updated_at` Google just moved. */
const both = (user: Who, used: 'main' | 'personal') => {
  const at = (which: string) => (which === used ? '2026-03-01T00:00:00Z' : '2026-02-01T00:00:00Z');
  signsIn(user, [
    identity({ email: 'Lan@Gmail.com', full_name: 'Someone Else' }, '2026-02-01T00:00:00Z', at('personal')),
    identity({ email: user.email.toUpperCase(), full_name: 'Lan Tran' }, '2026-01-01T00:00:00Z', at('main')),
  ]);
};
const profileOf = async (id: string) => (await sql('select full_name, personal_email, alumni from profiles where id = $1', [id]))[0];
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
      google(user, { full_name: name });
      await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    }
    expect(await nameOf(user.id)).toBe('Nguyễn Văn A');
    expect((await logins()).map((r) => [r.action, r.actor_id])).toEqual([['login.ok', user.id], ['login.ok', user.id]]);
  });

  test('uses `name` when there is no `full_name`, and cuts it at 80 characters', async () => {
    const user = await createUser();
    google(user, { name: 'a'.repeat(200) });
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await nameOf(user.id)).toBe('a'.repeat(80));
  });

  test('no name from Google: signed out, old name kept', async () => {
    const user = await createUser({ fullName: 'Lan Tran' });
    google(user, { full_name: '   ' });
    await expect(visit('code=abc')).rejects.toThrow(to('Your NTU Google account has no name. Contact NTU IT.'));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await nameOf(user.id)).toBe('Lan Tran');
  });

  test('a session without a Google identity is refused and logged against that person', async () => {
    const user = await createUser();
    exchange.mockResolvedValueOnce({ error: null, data: { user: { id: user.id, identities: [{ provider: 'email' }] } } });
    await expect(visit('code=abc')).rejects.toThrow(to(WRONG));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await sql(`select action, subject_id from audit`)).toEqual([{ action: 'login.failed', subject_id: user.id }]);
  });

  test('a linked personal account signs in: NTU name, alumni, address kept', async () => {
    const user = await createUser();
    both(user, 'personal');
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await profileOf(user.id)).toEqual({ full_name: 'Lan Tran', personal_email: 'lan@gmail.com', alumni: true });
  });

  test('signing in with NTU again removes the tag', async () => {
    const user = await createUser();
    both(user, 'personal');
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    both(user, 'main');
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await profileOf(user.id)).toEqual({ full_name: 'Lan Tran', personal_email: 'lan@gmail.com', alumni: false });
  });

  test('a second personal account is refused', async () => {
    const user = await createUser({ fullName: 'Lan Tran' });
    signsIn(user, [
      identity({ email: user.email, full_name: 'Lan Tran' }, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'),
      identity({ email: 'lan@gmail.com' }, '2026-02-01T00:00:00Z', '2026-02-01T00:00:00Z'),
      identity({ email: 'other@gmail.com' }, '2026-03-01T00:00:00Z', '2026-04-01T00:00:00Z'),
    ]);
    await expect(visit('code=abc')).rejects.toThrow(to('This account is not linked to TalkBuddyNTU'));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect((await logins()).map((r) => r.action)).toEqual(['login.failed']);
    expect(await profileOf(user.id)).toEqual({ full_name: 'Lan Tran', personal_email: null, alumni: false });
  });

  test('removing the link clears the address', async () => {
    const user = await createUser();
    both(user, 'personal');
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    google(user, { full_name: 'Lan Tran' });
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await profileOf(user.id)).toEqual({ full_name: 'Lan Tran', personal_email: null, alumni: false });
  });

  test('a renamed NTU address still signs in', async () => {
    const user = await createUser();
    google(user, { email: 'renamed@NTU.edu.vn', full_name: 'Lan Tran' });
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
  });

  test('the account used is the latest in time, not in string order', async () => {
    const user = await createUser();
    // `.12Z` sorts after `.123456Z` as text, though it is earlier
    signsIn(user, [
      identity({ email: user.email, full_name: 'Lan Tran' }, '2026-01-01T00:00:00Z', '2026-03-01T00:00:00.12Z'),
      identity({ email: 'lan@gmail.com' }, '2026-02-01T00:00:00Z', '2026-03-01T00:00:00.123456Z'),
    ]);
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
    expect(await profileOf(user.id)).toMatchObject({ alumni: true });
  });

  test.each([
    ['error=access_denied', 'Sign-in was cancelled'],
    ['error=server_error&error_description=%3Dsecret', WRONG],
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
  await expect(signInWithGoogle(new FormData())).rejects.toThrow('redirect https://accounts.google.test/x');
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'http://127.0.0.1:3000/auth/callback', queryParams: { prompt: 'select_account', hd: 'ntu.edu.vn' } },
  });
});

const KLASS = '/meetings/0b6f6d0e-3c1a-4f5e-9a7b-2d8c1e4f5a6b';
const asks = (next: string) => {
  const form = new FormData();
  form.set('next', next);
  return form;
};
const googleIsReady = () => {
  const signInWithOAuth = vi.fn(async () => ({ error: null, data: { url: 'https://accounts.google.test/x' } }));
  vi.mocked(supabaseSession).mockResolvedValue({ auth: { signInWithOAuth } } as never);
};

describe('coming back to a shared class', () => {
  beforeEach(() => {
    jar.clear();
    exchange.mockReset();
    vi.mocked(supabaseSession).mockResolvedValue({ auth: { exchangeCodeForSession: exchange, signOut } } as never);
  });

  test('both sign-in buttons keep a class address for the return', async () => {
    googleIsReady();
    await expect(signInWithGoogle(asks(KLASS))).rejects.toThrow('redirect https://');
    expect(jar.get('next')).toBe(KLASS);
    jar.clear();
    await expect(signInAsAlumni(asks(KLASS))).rejects.toThrow('redirect https://');
    expect(jar.get('next')).toBe(KLASS);
  });

  test('anything but a class address is not kept', async () => {
    googleIsReady();
    for (const bad of ['//evil.com', 'https://evil.com', '/admin/users']) {
      await expect(signInWithGoogle(asks(bad))).rejects.toThrow('redirect https://');
      expect(jar.has('next')).toBe(false);
    }
  });

  test('after Google the person lands on the class, once', async () => {
    const user = await createUser();
    google(user, { full_name: 'Lan Tran' });
    jar.set('next', KLASS);
    await expect(visit('code=abc')).rejects.toThrow(`redirect ${KLASS}`);
    expect(jar.has('next')).toBe(false);
    google(user, { full_name: 'Lan Tran' });
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
  });

  test('a tampered cookie goes home', async () => {
    const user = await createUser();
    google(user, { full_name: 'Lan Tran' });
    jar.set('next', '//evil.com');
    await expect(visit('code=abc')).rejects.toThrow(/^redirect \/$/);
  });

  test('a cancelled sign-in clears it, so the next one is not sent to the class', async () => {
    jar.set('next', KLASS);
    await expect(visit('error=access_denied')).rejects.toThrow(to('Sign-in was cancelled'));
    expect(jar.has('next')).toBe(false);
  });

  test('a signed-out visitor to a class is sent to sign in with that class to come back to', async () => {
    vi.mocked(currentUserId).mockResolvedValue(null as never);
    await expect(signedIn(KLASS)).rejects.toThrow(`redirect /login?next=${encodeURIComponent(KLASS)}`);
    await expect(signedIn()).rejects.toThrow(/^redirect \/login$/);
  });
});

test('an account with no name is sent to sign in with Google', async () => {
  const user = await createUser({ fullName: '' });
  vi.mocked(currentUserId).mockResolvedValue(user.id);
  await expect(signedIn()).rejects.toThrow(to('Sign in with your NTU Google account'));
});

test('the database takes one personal and one NTU Google account per person', async () => {
  const user = await createUser();
  const link = (email: string, provider = 'google') =>
    sql('insert into auth.identities (provider_id, user_id, identity_data, provider) values ($1, $2, $3, $4)', [
      `${provider}-${user.id}-${email}`, user.id, { sub: email, email }, provider,
    ]);
  await link(user.email);
  await link('lan@gmail.com');
  await expect(link('other@gmail.com')).rejects.toThrow('already linked');
  await expect(link('second@NTU.edu.vn')).rejects.toThrow('already linked');
  await link('other@gmail.com', 'github');
});

test('the alumni button does not narrow Google to NTU', async () => {
  const signInWithOAuth = vi.fn(async () => ({ error: null, data: { url: 'https://accounts.google.test/x' } }));
  vi.mocked(supabaseSession).mockResolvedValue({ auth: { signInWithOAuth } } as never);
  await expect(signInAsAlumni(new FormData())).rejects.toThrow('redirect https://accounts.google.test/x');
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'http://127.0.0.1:3000/auth/callback', queryParams: { prompt: 'select_account' } },
  });
});

describe('linking a personal account', () => {
  const unlinkIdentity = vi.fn(async () => ({ error: null }));
  const linkIdentity = vi.fn(async () => ({ error: null, data: { url: 'https://accounts.google.test/link' } }));
  const getUser = vi.fn();
  const back = (query: string) => linked(new Request(`http://127.0.0.1:3000/auth/linked?${query}`));
  const toSettings = (message: string) => `redirect /settings?error=${encodeURIComponent(message)}`;
  const has = (user: Who, ...emails: string[]) =>
    getUser.mockResolvedValue({
      data: { user: { id: user.id, email: user.email, identities: [user.email, ...emails].map((email) => identity({ email }, '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z')) } },
    });
  const links = () => sql(`select action, actor_id from audit where action like 'account.%' order by id`);

  beforeEach(async () => {
    vi.clearAllMocks();
    exchange.mockReset();
    await sql('truncate public.audit');
    vi.mocked(supabaseSession).mockResolvedValue({ auth: { exchangeCodeForSession: exchange, signOut, getUser, linkIdentity, unlinkIdentity } } as never);
  });

  test('asks Google for any account and returns to /auth/linked', async () => {
    has(await createUser());
    expect(await linkPersonal('http://127.0.0.1:3000')).toBe('https://accounts.google.test/link');
    expect(linkIdentity).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: 'http://127.0.0.1:3000/auth/linked', queryParams: { prompt: 'select_account' } },
    });
  });

  test('linking saves the address and does not tag', async () => {
    const user = await createUser();
    vi.mocked(currentUserId).mockResolvedValue(user.id);
    both(user, 'personal');
    await expect(back('code=abc')).rejects.toThrow(/^redirect \/settings$/);
    expect(await profileOf(user.id)).toMatchObject({ personal_email: 'lan@gmail.com', alumni: false });
    expect(await links()).toEqual([{ action: 'account.link', actor_id: user.id }]);
  });

  test.each([
    ['error=server_error&error_description=%3Dsecret', 'That account could not be linked'],
    ['error=access_denied', 'Linking was cancelled'],
    ['error=server_error&error_code=identity_already_exists', 'Could not be linked because this Google account is already linked to another NTU account'],
  ])('a failed or cancelled link returns to the settings: %s', async (query, message) => {
    await expect(back(query)).rejects.toThrow(toSettings(message));
    expect(signOut).not.toHaveBeenCalled();
    expect(await links()).toEqual([]);
  });

  test('a used code says so and keeps the session', async () => {
    const user = await createUser();
    vi.mocked(currentUserId).mockResolvedValue(user.id);
    has(user);
    exchange.mockResolvedValueOnce({ error: { message: 'used' }, data: { user: null } });
    await expect(back('code=abc')).rejects.toThrow(toSettings('That account could not be linked'));
    expect(signOut).not.toHaveBeenCalled();
  });

  test('a link whose address was never saved is saved on the next press', async () => {
    const user = await createUser();
    has(user, 'Lan@Gmail.com');
    expect(await linkPersonal('http://127.0.0.1:3000')).toBe('/settings');
    expect(linkIdentity).not.toHaveBeenCalled();
    expect(await profileOf(user.id)).toMatchObject({ personal_email: 'lan@gmail.com', alumni: false });
    expect(await links()).toEqual([{ action: 'account.link', actor_id: user.id }]);
  });

  test('a failed exchange after a link that did happen saves the address without an error', async () => {
    const user = await createUser();
    vi.mocked(currentUserId).mockResolvedValue(user.id);
    has(user, 'lan@gmail.com');
    exchange.mockResolvedValueOnce({ error: { message: 'no verifier' }, data: { user: null } });
    await expect(back('code=abc')).rejects.toThrow(/^redirect \/settings$/);
    expect(await profileOf(user.id)).toMatchObject({ personal_email: 'lan@gmail.com' });
  });

  test('a signed-out visitor cannot use a code, and one for another account is signed out', async () => {
    vi.mocked(currentUserId).mockResolvedValue(null);
    await expect(back('code=abc')).rejects.toThrow(/^redirect \/login$/);
    expect(exchange).not.toHaveBeenCalled();

    const [me, other] = [await createUser(), await createUser()];
    vi.mocked(currentUserId).mockResolvedValue(me.id);
    both(other, 'personal');
    await expect(back('code=abc')).rejects.toThrow(/^redirect \/login$/);
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(await profileOf(other.id)).toMatchObject({ personal_email: null });
    expect(await links()).toEqual([]);
  });

  test('removing clears the address', async () => {
    const user = await createUser();
    await sql(`update profiles set personal_email = 'lan@gmail.com' where id = $1`, [user.id]);
    has(user, 'lan@gmail.com');
    await unlinkPersonal(user.id);
    expect(unlinkIdentity).toHaveBeenCalledWith(expect.objectContaining({ identity_data: { email: 'lan@gmail.com' } }));
    expect(await profileOf(user.id)).toMatchObject({ personal_email: null, alumni: false });
    expect(await links()).toEqual([{ action: 'account.unlink', actor_id: user.id }]);
  });

  test('an alumnus cannot remove the account they signed in with', async () => {
    const user = await createUser();
    await sql(`update profiles set personal_email = 'lan@gmail.com', alumni = true where id = $1`, [user.id]);
    has(user, 'lan@gmail.com');
    await expect(unlinkPersonal(user.id)).rejects.toThrow('Sign in with your NTU account to remove this');
    expect(unlinkIdentity).not.toHaveBeenCalled();
    expect(await profileOf(user.id)).toMatchObject({ personal_email: 'lan@gmail.com' });
  });
});
