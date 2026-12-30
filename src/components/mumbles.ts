import type { T } from '@/lib/lang';

/** What Gió says when she is woken at night, one after the other. */
export const mumble = (taps: number, t: T) => {
  const all = [
    t('Mmm… five more minutes…', 'Ưm… năm phút nữa thôi…'),
    t('Is it morning yet?', 'Trời sáng chưa?'),
    t('I dreamt of a giant fish…', 'Mình mơ thấy một con cá khổng lồ…'),
    t('Shh… still studying… zzz', 'Suỵt… mình vẫn đang học mà… zzz'),
  ];
  return all[(taps - 1) % all.length];
};
