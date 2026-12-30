import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { inLang } from '@/lib/messages-vi';

/** Only admins can meet these, and the admin pages stay in English. */
const ADMIN = new Set([
  'You cannot approve your own application', 'You cannot decide your own application', 'You cannot lift your own block', 'You cannot remove a flag from yourself',
  'You cannot decide a case about yourself or your class', 'You cannot open a case about yourself or your class',
  'You cannot change your own account status, ask another admin to do it for yourself', 'A moderator cannot act on an owner', 'A different admin has to decide the appeal',
  'The last owner cannot be removed', 'This application is no longer waiting', 'This appeal does not exist', 'This report does not exist',
  'Decline this on the Tutor applications page, with a reason', 'Only an owner can do this', 'Only an admin can do this',
  'The ledger is append-only; add a correction entry instead', 'The audit log is append-only', 'The chances must add up to 100, they add up to %',
  'Priority booking cannot be a 30-day gift', 'A 30-day gift stays out of the shop. Untick "30-day gift" first.', 'Priority booking belongs in the student shop',
  'That look design cannot be saved', 'Choose a shop', 'Enter a name (up to 60 characters)', 'Choose how rare it is', 'Choose at least one item', 'Rename one item at a time',
  'The lucky-shop price must be a whole number above 0, or empty to not sell it', 'That item no longer exists', 'Use whole numbers, zero or more',
  'Give a title of up to 120 characters', 'Give a text of up to 2000 characters', 'Choose the first and last day', 'The last day cannot be before the first day', 'That event is gone',
  'That kind of item is not available yet', 'Give a reason, up to 500 characters',
]);

const files = (dir: string, kind: RegExp): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name), kind) : kind.test(f.name) ? [join(dir, f.name)] : []));
const texts = (dir: string, kind: RegExp, pattern: RegExp) => files(dir, kind).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(pattern)].map((m) => m[2]));

const code = texts('src', /\.tsx?$/, /new AppError\((['"`])(.+?)\1[,)]/g).map((s) => s.replace(/\$\{formatVN.*?\}/, '30 Dec 2026, 18:30').replace(/\$\{.*?\}/g, 'Thai'));
// the Google sign-in files refuse without an AppError: every sentence in them that starts with a capital is a refusal
const signIn = texts('src/app/auth', /route\.ts$/, /(')([A-Z][^'\n]* [^'\n]*)'/g);
const database = texts('supabase/migrations', /\.sql$/, /raise exception (')((?:[^']|'')*)'/g).map((s) => s.replaceAll("''", "'").replaceAll('meetings', 'classes').replaceAll('meeting', 'class').replaceAll('%%', '%'));

test('every refusal a student or tutor can meet has a Vietnamese text', () => {
  expect(code.length).toBeGreaterThan(80);
  expect(database.length).toBeGreaterThan(60);
  expect(signIn).toContain('Linking was cancelled');
  expect(signIn).toContain('Your NTU Google account has no name. Contact NTU IT.');
  const missing = [...new Set([...code, ...signIn, ...database])].filter((m) => !ADMIN.has(m) && inLang(m, 'vi') === m);
  expect(missing).toEqual([]);
});

test('English stays as it is, and so does what somebody typed', () => {
  expect(inLang('Please sign in', 'en')).toBe('Please sign in');
  expect(inLang('Đi thi mất rồi', 'vi')).toBe('Đi thi mất rồi');
  // the names on the form
  expect(inLang('Tick “Japanese” to include it, or clear what you chose there', 'vi')).toContain('“Tiếng Nhật”');
  expect(inLang('Tick “Other” to include it, or clear what you chose there', 'vi')).toContain('“Khác”');
  expect(inLang('Choose your level in French', 'vi')).toBe('Hãy chọn trình độ tiếng Pháp của bạn');
  expect(inLang('Your account is blocked until 3 Jan 2027, 18:30', 'vi')).toBe('Tài khoản của bạn bị khóa đến 18:30, 03/01/2027');
});
