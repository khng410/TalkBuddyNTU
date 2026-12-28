import { describe, expect, test } from 'vitest';
import { pickVoice } from '@/components/say';

const voice = (lang: string, localService = true) => ({ lang, localService });

describe('the voice Gió speaks with', () => {
  test.each(['en-US', 'en-GB', 'en_US'])('%s on the device wins over an online one', (lang) => {
    const here = voice(lang);
    expect(pickVoice([voice('vi-VN'), voice('en-US', false), voice('en-AU'), here])).toBe(here);
  });
  test('another English is taken when there is nothing better', () => {
    const australian = voice('en-AU');
    expect(pickVoice([voice('vi-VN'), australian])).toBe(australian);
  });
  test.each([[[voice('vi-VN')]], [[]]])('without an English voice there is none', (voices) => {
    expect(pickVoice(voices)).toBeNull();
  });
});
