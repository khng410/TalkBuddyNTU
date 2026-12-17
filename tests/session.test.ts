import { randomUUID } from 'node:crypto';
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { db } from '@/lib/db';
import { userIdOf } from '@/lib/session';
import { anon, resetDb } from './helpers';

const password = 'correct-horse-battery-1';

async function signedInClient() {
  const email = `s${randomUUID().slice(0, 8)}@ntu.edu.vn`;
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const client = anon();
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { client, id: data.user.id, session: signedIn.data.session };
}

describe('the signed-in id from a token', () => {
  beforeAll(resetDb);
  afterEach(() => vi.restoreAllMocks());

  test('is the person the token was issued to, without asking the sign-in service', async () => {
    const { client, id } = await signedInClient();
    const real = globalThis.fetch;
    const asked: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      asked.push(String(input instanceof Request ? input.url : input));
      return real(input, init);
    });
    expect(await userIdOf(client)).toBe(id);
    expect(asked.filter((url) => url.includes('/auth/v1/user'))).toEqual([]);
  });

  test('is null when nobody is signed in', async () => {
    expect(await userIdOf(anon())).toBeNull();
  });

  test('is null when the token was tampered with', async () => {
    const { session } = await signedInClient();
    const forged = anon();
    const token = session!.access_token;
    await forged.auth.setSession({ access_token: token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA'), refresh_token: session!.refresh_token });
    // the forged token really is what the client holds, so null comes from the signature check
    expect((await forged.auth.getSession()).data.session?.access_token).not.toBe(token);
    expect(await userIdOf(forged)).toBeNull();
  });
});
