import { describe, expect, test } from 'vitest';
import type { Rarity } from '@/lib/rarity';
import type { Item } from '@/lib/shop';
import { browse, readChoices, writeChoices } from '@/lib/shop-view';

let n = 0;
const item = (name: string, price: number, type = 'hat', rarity: Rarity = 'normal', shop: Item['shop'] = 'student'): Item => ({ id: `i${n++}`, shop, type, name, price, look: '', active: true, rarity, on_wheel: true, lucky_price: null, gift: false });
const items = [item('Dragon', 450, 'hat', 'rare'), item('apple (red)', 5, 'badge'), item('Zebra', 950, 'frame', 'epic'), item('Cap', 50), item('Tutor hat', 10, 'hat', 'normal', 'tutor')];
const names = (search: string, isTutor = false) => browse(items, readChoices(search, isTutor)).rows.map((i) => i.name);

describe('browse', () => {
  test('shows the chosen shop, by price low to high unless told otherwise', () => {
    expect(names('')).toEqual(['apple (red)', 'Cap', 'Dragon', 'Zebra']);
    expect(names('shop=tutor', true)).toEqual(['Tutor hat']);
  });

  test('sorts names Z to A without minding capitals, and price high to low', () => {
    expect(names('sort=name-desc')).toEqual(['Zebra', 'Dragon', 'Cap', 'apple (red)']);
    expect(names('sort=name-asc')).toEqual(['apple (red)', 'Cap', 'Dragon', 'Zebra']);
    expect(names('sort=price-desc')).toEqual(['Zebra', 'Dragon', 'Cap', 'apple (red)']);
  });

  test('filters by kind, rarity, price and name', () => {
    expect(names('kind=hat')).toEqual(['Cap', 'Dragon']);
    expect(names('rarity=epic')).toEqual(['Zebra']);
    expect(names('min=10&max=500')).toEqual(['Cap', 'Dragon']);
    expect(names('q=++DRA+')).toEqual(['Dragon']);
  });

  test('reads a bracket in the name search as plain text', () => {
    expect(names('q=(')).toEqual(['apple (red)']);
  });

  test('shows nothing when min is above max', () => {
    expect(browse(items, readChoices('min=500&max=10', false))).toMatchObject({ rows: [], total: 0, page: 1, pages: 1 });
  });

  test('cuts a page per shop, and pulls a far page back to the last one', () => {
    const many = Array.from({ length: 25 }, (_, i) => item(`n${i}`, i));
    expect(browse(many, readChoices('student_page=3', false))).toMatchObject({ page: 3, pages: 3, total: 25 });
    expect(browse(many, readChoices('student_page=3', false)).rows).toHaveLength(5);
    expect(browse(many, readChoices('student_page=99', false)).page).toBe(3);
  });
});

describe('the address', () => {
  test('falls back to defaults for junk', () => {
    const junk = readChoices('min=abc&max=-3&rarity=bogus&sort=bogus&kind=zzz&student_page=-4&tutor_page=x&shop=tutor', false);
    expect(junk).toMatchObject({ shop: 'student', kind: 'all', rarity: '', min: '', max: '', sort: 'price-asc', pages: { student: 1, tutor: 1 } });
  });

  test('gives the tutor shop and its page only to tutors', () => {
    expect(readChoices('shop=tutor&tutor_page=3&student_page=2', true)).toMatchObject({ shop: 'tutor', pages: { student: 2, tutor: 3 } });
    expect(readChoices('shop=tutor&tutor_page=3', false)).toMatchObject({ shop: 'student' });
    expect(writeChoices(readChoices('shop=tutor&tutor_page=3', true), false)).not.toContain('tutor');
  });

  test('writes defaults as nothing, and a full choice back the way it was read', () => {
    expect(writeChoices(readChoices('', true), true)).toBe('');
    const full = 'shop=tutor&kind=hat&rarity=rare&min=10&max=900&q=cap&sort=name-desc&student_page=2&tutor_page=3';
    expect(writeChoices(readChoices(full, true), true)).toBe(full);
  });

  test('a smuggled address stays inside the shop', () => {
    const out = writeChoices(readChoices('//evil.example&shop=https://x&q=a', true), true);
    expect(out).not.toContain('//');
    expect(out).not.toContain('http');
    expect(out).toBe('q=a');
  });
});
