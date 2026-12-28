import { describe, expect, test } from 'vitest';
import { classPath } from '@/lib/next-path';

const id = '0b6f6d0e-3c1a-4f5e-9a7b-2d8c1e4f5a6b';

describe('where a sign-in may send someone back to', () => {
  test('a class page is allowed', () => {
    expect(classPath(`/meetings/${id}`)).toBe(`/meetings/${id}`);
  });
  test('the settings page, which reminder emails link to, is allowed', () => {
    expect(classPath('/settings')).toBe('/settings');
  });
  test('Talk with Gió is allowed', () => {
    expect(classPath('/speak')).toBe('/speak');
  });
  test.each(['/meetings/requests', '/meetings/requests/new', `/meetings/requests/${id}`])('%s, which students share, is allowed', (path) => {
    expect(classPath(path)).toBe(path);
  });
  test('an upper-case id is lower-cased', () => {
    expect(classPath(`/meetings/${id.toUpperCase()}`)).toBe(`/meetings/${id}`);
  });
  test.each([
    '//evil.com', '/settings/x', '/speak/x', '/speak?topic=travel', '/settings?error=x', '//settings', 'https://evil.com', '/\\evil', '/meetings/not-a-uuid', '/meetings/requests/x', `/meetings/requests/new/${id}`, `/meetings/${id}/room`, `/meetings/${id}?x=1`, `/meetings/${id}\n`, '',
  ])('%j is refused', (value) => {
    expect(classPath(value)).toBeNull();
  });
  test('a missing or repeated value is refused', () => {
    expect(classPath(undefined)).toBeNull();
    expect(classPath(['a', 'b'])).toBeNull();
    expect(classPath(null)).toBeNull();
  });
});
