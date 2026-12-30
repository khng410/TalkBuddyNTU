import { EN, type T } from './lang';
import { RARITIES } from './rarity';
import type { Item, Role } from './shop';

/** What can be worn, in the order it is listed. */
export const WORN_KINDS = [['hat', 'Hats'], ['avatar', 'Avatars'], ['frame', 'Frames'], ['badge', 'Badges']] as const;
/** The choices of a filter by kind. */
export const KINDS = [['all', 'All'], ...WORN_KINDS] as const;
/** The kind asked for in an address, or all. */
export const kindOf = (asked?: string | null) => (KINDS.some(([k]) => k === asked) ? (asked as string) : 'all');

export const SORTS = [
  ['price-asc', 'Price, low to high'],
  ['price-desc', 'Price, high to low'],
  ['name-asc', 'Name, A to Z'],
  ['name-desc', 'Name, Z to A'],
] as const;
export type Sort = (typeof SORTS)[number][0];

const VI: Record<string, string> = {
  Hats: 'Mũ', Avatars: 'Ảnh đại diện', Frames: 'Khung tên', Badges: 'Huy hiệu', All: 'Tất cả', Perks: 'Đặc quyền',
  'Price, low to high': 'Giá thấp đến cao', 'Price, high to low': 'Giá cao đến thấp', 'Name, A to Z': 'Tên A đến Z', 'Name, Z to A': 'Tên Z đến A',
};
/** The label of a kind or an order from the lists above. */
export const labelIn = (label: string, t: T = EN) => t(label, VI[label] ?? label);

/** What the person has chosen in the shop. Runs in the browser too, so it imports nothing that is server-only. */
export type Choices = { shop: Role; kind: string; rarity: string; min: string; max: string; q: string; sort: Sort; pages: Record<Role, number> };

const whole = (text: string | null) => (text && /^\d+$/.test(text) ? text : '');
const pageOf = (text: string | null) => Math.max(1, Number(whole(text)) || 1);

/** The choices an address (the part after "?") stands for; anything that makes no sense falls back to its default. */
export function readChoices(search: string, isTutor: boolean): Choices {
  const p = new URLSearchParams(search);
  return {
    shop: isTutor && p.get('shop') === 'tutor' ? 'tutor' : 'student',
    kind: kindOf(p.get('kind')),
    rarity: RARITIES.find((r) => r === p.get('rarity')) ?? '',
    min: whole(p.get('min')),
    max: whole(p.get('max')),
    q: p.get('q') ?? '',
    sort: SORTS.find(([s]) => s === p.get('sort'))?.[0] ?? 'price-asc',
    pages: { student: pageOf(p.get('student_page')), tutor: pageOf(p.get('tutor_page')) },
  };
}

/** The address (without "?") for some choices; defaults are left out, and the tutor shop is only written for tutors. */
export function writeChoices(c: Choices, isTutor: boolean): string {
  const p = new URLSearchParams();
  const put = (key: string, value: string) => value && p.set(key, value);
  put('shop', isTutor && c.shop === 'tutor' ? 'tutor' : '');
  put('kind', c.kind === 'all' ? '' : c.kind);
  put('rarity', c.rarity);
  put('min', c.min);
  put('max', c.max);
  put('q', c.q.trim());
  put('sort', c.sort === 'price-asc' ? '' : c.sort);
  put('student_page', c.pages.student > 1 ? String(c.pages.student) : '');
  put('tutor_page', isTutor && c.pages.tutor > 1 ? String(c.pages.tutor) : '');
  return p.toString();
}

/** The chosen shop's items that match, in the chosen order, cut to the page that shop is on. */
export function browse<T extends Item>(items: T[], c: Choices, size = 10) {
  const [min, max, word] = [c.min === '' ? undefined : Number(c.min), c.max === '' ? undefined : Number(c.max), c.q.trim().toLowerCase()];
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const order: Record<Sort, (a: T, b: T) => number> = {
    'price-asc': (a, b) => a.price - b.price || byName(a, b),
    'price-desc': (a, b) => b.price - a.price || byName(a, b),
    'name-asc': byName,
    'name-desc': (a, b) => byName(b, a),
  };
  const found = items
    .filter(
      (i) =>
        i.shop === c.shop &&
        (c.kind === 'all' || i.type === c.kind) &&
        (!c.rarity || i.rarity === c.rarity) &&
        (min === undefined || i.price >= min) &&
        (max === undefined || i.price <= max) &&
        i.name.toLowerCase().includes(word),
    )
    .sort(order[c.sort]);
  const pages = Math.max(1, Math.ceil(found.length / size));
  const page = Math.min(pages, c.pages[c.shop]);
  return { rows: found.slice((page - 1) * size, page * size), total: found.length, page, pages };
}
