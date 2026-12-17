import { expect, test } from 'vitest';
import { paged } from '@/lib/paging';

const list = Array.from({ length: 25 }, (_, i) => i);

test('pages a list and pulls a bad page into range', () => {
  expect(paged(list, undefined, 10)).toMatchObject({ rows: list.slice(0, 10), page: 1, pages: 3 });
  expect(paged(list, '3', 10).rows).toEqual([20, 21, 22, 23, 24]);
  expect(paged(list, '99', 10).page).toBe(3);
  expect(paged(list, 'x', 10).page).toBe(1);
  expect(paged([], '2', 10)).toEqual({ rows: [], page: 1, pages: 1 });
});
