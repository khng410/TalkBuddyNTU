import { expect, test } from 'vitest';
import { islandSize, place, seaChart } from '@/lib/sea-chart';

const at = (id: string, language: string, level: string) => ({ id, language, level });
const cell = (chart: ReturnType<typeof seaChart>, language: string, level: string) =>
  chart!.coasts.find((c) => c.language === language)!.cells.find((c) => c.level === level)!;

test('islands grow at 1, 2, 4 and 8 classes', () => {
  expect([1, 2, 3, 4, 7, 8, 40].map(islandSize)).toEqual([0, 1, 1, 2, 2, 3, 3]);
});

test('EN is English; an unknown language or level has no place', () => {
  expect(place({ language: ' EN ', level: 'b1' })).toEqual({ language: 'English', level: 'B1' });
  expect(place({ language: 'French', level: 'NA' })).toBeNull();
  expect(place({ language: 'constructor', level: 'A1' })).toBeNull();
});

test('counts classes, marks the latest, and keeps the rest for the line under the chart', () => {
  const chart = seaChart([at('1', 'EN', 'B1'), at('0', 'English', 'NA'), at('2', 'English', 'B1'), at('3', 'French', 'A1')], [], []);
  expect(chart!.elsewhere).toBe(1);
  expect(chart!.coasts.map((c) => c.language)).toEqual(['English', 'French']);
  expect(cell(chart, 'English', 'B1')).toMatchObject({ been: 2, latest: true });
  expect(cell(chart, 'French', 'A1')).toMatchObject({ been: 1, latest: false });
});

test('a flag goes to the soonest booked class, and an open class keeps the words the class finder needs', () => {
  const chart = seaChart([at('1', 'English', 'B1')], [at('soon', 'French', 'C2'), at('later', 'French', 'C2')], [at('o', 'EN', 'B2'), at('p', 'EN', 'B2')]);
  expect(cell(chart, 'French', 'C2').booked).toEqual({ id: 'soon', count: 2 });
  expect(cell(chart, 'English', 'B2').open).toEqual({ href: '/meetings?language=EN&level=B2', count: 2 });
});

test('no boat when the latest class cannot be drawn', () => {
  const chart = seaChart([at('0', 'English', 'NA'), at('1', 'English', 'B1')], [], []);
  expect(chart!.coasts.flatMap((c) => c.cells).some((c) => c.latest)).toBe(false);
});

test('counts only the open classes its link will show', () => {
  const chart = seaChart([at('1', 'French', 'B1')], [], [at('o', 'EN', 'B1'), at('p', 'English', 'B1')]);
  expect(cell(chart, 'English', 'B1').open).toEqual({ href: '/meetings?language=EN&level=B1', count: 1 });
});

test('one new coast at most, from the soonest open class', () => {
  const chart = seaChart([at('1', 'English', 'B1')], [], [at('a', 'Korean', 'A1'), at('b', 'Chinese', 'A1'), at('c', 'Korean', 'B1')]);
  expect(chart!.coasts.map((c) => [c.language, c.isNew])).toEqual([['English', false], ['Korean', true]]);
  expect(cell(chart, 'Korean', 'B1').open?.count).toBe(1);
});

test('no chart before the first class, or with nothing to draw', () => {
  expect(seaChart([], [at('1', 'English', 'B1')], [])).toBeNull();
  expect(seaChart([at('1', 'NA', 'NA')], [], [])).toBeNull();
});
