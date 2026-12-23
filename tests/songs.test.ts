import { expect, test } from 'vitest';
import levels from '@/lib/song-levels.json';
import { fileOf, genreFor, GENRES, levelAt } from '@/lib/songs';

const songs = Object.values(GENRES).flat();

test.each([
  ['/events', null, 'World'],
  ['/wheel', null, 'World'],
  ['/meetings', null, 'Contemporary'],
  ['/meetings/abc', null, 'Contemporary'],
  ['/admin/events', null, 'Contemporary'],
  ['/events', 'Jazz', 'Jazz'],
  ['/shop', 'Jazz', 'Jazz'],
  ['/shop', 'Polka', 'Contemporary'], // saved once, since taken off the list
  ['/shop', 'toString', 'Contemporary'],
  ['/meetings/abc/room', null, null],
  ['/meetings/abc/room', 'Jazz', null],
])('on %s with %s chosen: %s', (path, chosen, genre) => {
  expect(genreFor(path, chosen)).toBe(genre);
});

test('3 to 5 songs a genre, each with a file of its own and its loudness', () => {
  for (const [genre, list] of Object.entries(GENRES)) {
    expect(list.length, genre).toBeGreaterThanOrEqual(3);
    expect(list.length, genre).toBeLessThanOrEqual(5);
  }
  const files = songs.map(fileOf);
  expect(new Set(files).size).toBe(songs.length);
  expect(files.filter((f) => !/^[a-z0-9-]+$/.test(f))).toEqual([]);
  expect(Object.keys(levels).sort()).toEqual([...files].sort());
  // at least a minute and a half of it, ten a second
  expect(files.filter((f) => !((levels as Record<string, string>)[f]?.length > 900))).toEqual([]);
});

test('the loudness at a moment, from 0 to 1', () => {
  expect(levelAt('0z', 0)).toBe(0);
  expect(levelAt('0z', 0.1)).toBe(1);
  expect(levelAt('0i', 0.15)).toBeCloseTo(18 / 35);
  expect(levelAt('0z', 0.2)).toBe(0); // past the end
  expect(levelAt('0z', NaN)).toBe(0);
  expect(levelAt(undefined, 3)).toBe(0);
});
