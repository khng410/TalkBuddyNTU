import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';

const made: string[] = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// built in pieces so the real hook does not refuse this very file
const supabaseKey = ['sb', 'secret', 'abcdefghijklmnopqrstuvwx'].join('_');
const resendKey = ['re', 'AbCd1234', 'abcdefghijklmnopqrstuvwx'].join('_');
const envValue = 'zz-local-only-' + 'value-123456';

/** A fresh repository that uses this project's hook; returns what committing `files` does. */
function commit(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'hook-'));
  made.push(dir);
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
  git('init', '-q');
  mkdirSync(join(dir, '.githooks'));
  copyFileSync(resolve('.githooks/pre-commit'), join(dir, '.githooks/pre-commit'));
  execFileSync('chmod', ['+x', join(dir, '.githooks/pre-commit')]);
  git('config', 'core.hooksPath', '.githooks');
  writeFileSync(join(dir, '.env.local'), `SUPABASE_SECRET_KEY=${envValue}\nNEXT_PUBLIC_SUPABASE_URL=http://example.invalid\n`);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  git('add', '-f', ...Object.keys(files));
  const run = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'x'], {
    cwd: dir,
    encoding: 'utf8',
  });
  return { ok: run.status === 0, output: run.stdout + run.stderr };
}

describe('pre-commit secret check', () => {
  test('blocks a value from .env.local without printing it', () => {
    const result = commit({ 'notes.txt': `key is ${envValue}\n` });
    expect(result.ok).toBe(false);
    expect(result.output).toContain('notes.txt');
    expect(result.output).not.toContain(envValue);
  });

  test('blocks a Supabase secret key or a Resend key anywhere', () => {
    for (const key of [supabaseKey, resendKey]) {
      const result = commit({ 'a.ts': `const k = '${key}';\n` });
      expect(result.ok).toBe(false);
      expect(result.output).not.toContain(key);
    }
  });

  test('blocks an env file itself', () => {
    expect(commit({ '.env.production': 'A=b\n' }).ok).toBe(false);
  });

  test('allows a normal commit, public values and the example env file', () => {
    const result = commit({ 'a.ts': "export const url = 'http://example.invalid';\n", '.env.example': 'SUPABASE_SECRET_KEY=\n' });
    expect(result).toMatchObject({ ok: true });
  });
});
