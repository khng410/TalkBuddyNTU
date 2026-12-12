import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, test } from 'vitest';
import { anon, createUser, resetDb, sql } from './helpers';

const signUp = (email: string) => anon().auth.signInWithOtp({ email });

describe('NTU sign-up', () => {
  beforeAll(resetDb);

  test.each(['a@gmail.com', 'a@ntu.edu.vn.evil.com', 'a@sv.ntu.edu.vn'])('rejects %s', async (email) => {
    expect((await signUp(email)).error).toBeTruthy();
    expect(await sql('select 1 from auth.users where lower(email) = lower($1)', [email])).toHaveLength(0);
  });

  test.each(['a@ntu.edu.vn', 'B@NTU.EDU.VN'])('accepts %s', async (email) => {
    expect((await signUp(email)).error).toBeNull();
    expect(await sql('select 1 from profiles where email = lower($1)', [email])).toHaveLength(1);
  });

  test('password sign-up gives no session before the email is confirmed', async () => {
    const email = `p${randomUUID().slice(0, 8)}@ntu.edu.vn`;
    const { data } = await anon().auth.signUp({ email, password: 'correct-horse-battery' });
    expect(data.session).toBeNull();
  });

  test('an existing account cannot change to a non-NTU email', async () => {
    const user = await createUser();
    await expect(sql(`update auth.users set email = 'x@gmail.com' where id = $1`, [user.id])).rejects.toThrow();
  });

  test('the browser key cannot read profiles', async () => {
    const { data } = await anon().from('profiles').select('*');
    expect(data ?? []).toHaveLength(0);
  });
});
