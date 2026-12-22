import { describe, expect, test } from 'vitest';
import { cleanLook, frameStyle, parseLook, writeLook } from '@/lib/look';

const pic = '0b9d8a9e-3c1f-4a53-9a62-7d1d6f3b2a10';

describe('item looks', () => {
  test('plain emoji and colours stay as they are', () => {
    for (const look of ['🐠', '🎩✨', '#6a994e', 'gold', '']) {
      expect(parseLook(look)).toBeNull();
      expect(cleanLook(` ${look} `)).toBe(look);
    }
    expect(cleanLook('x'.repeat(30))).toHaveLength(20);
    expect(frameStyle('gold', 2)).toEqual({ border: '2px solid gold' });
  });

  test('a design is kept, and one that says nothing extra becomes plain text', () => {
    const design = { pic, bg: '#ffd166', move: 'bob' };
    expect(parseLook(cleanLook(JSON.stringify(design))!)).toEqual(design);
    expect(writeLook({ e: '🐠' })).toBe('🐠');
    expect(writeLook({ e: '', bg: '#ffd166' })).toBe('');
    expect(frameStyle('', 4)).toEqual({});
    expect(writeLook({ c: '#6a994e', s: 'solid' })).toBe('#6a994e');
    expect(frameStyle('{"c":"#6a994e","s":"double"}', 2)).toEqual({ border: '3px double #6a994e' });
  });

  test('an unsound design is refused', () => {
    for (const bad of [
      '{',
      '{}',
      '{"e":"abc"}',
      '{"pic":"../../etc"}',
      '{"e":"🐠","bg":"url(x)"}',
      '{"e":"🐠","move":"spin"}',
      '{"c":"#6a994e","s":"gradient"}',
      `{"e":"🐠","pic":"${pic}"}`,
    ]) {
      expect(cleanLook(bad), bad).toBeNull();
    }
  });
});
