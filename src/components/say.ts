'use client';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { quiet } from './beat';

/** Android writes en_US. */
const tag = (lang: string) => lang.replace('_', '-');

/** The English voice to ask for: American or British, on the device if there is one, else any English. */
export function pickVoice<V extends { lang: string; localService: boolean }>(voices: V[]): V | null {
  const english = voices.filter((v) => /^en\b/i.test(tag(v.lang)));
  const usual = english.filter((v) => /^en-(us|gb)\b/i.test(tag(v.lang)));
  return usual.find((v) => v.localService) ?? usual[0] ?? english[0] ?? null;
}

const synth = () => (typeof window === 'undefined' ? undefined : window.speechSynthesis);
// the voices may arrive after the page; older Safari cannot say when
const watch = (changed: () => void) => {
  synth()?.addEventListener?.('voiceschanged', changed);
  return () => synth()?.removeEventListener?.('voiceschanged', changed);
};
const language = () => tag(pickVoice(synth()?.getVoices() ?? [])?.lang ?? '');

/** Gió reads aloud with the device's own voice. `can` is false without an English one: a Vietnamese voice would teach wrong sounds. */
export function useSay() {
  const lang = useSyncExternalStore(watch, language, () => '');
  // also keeps the sentence alive: Chrome may drop one nobody holds, and then never says that it ended
  const saying = useRef<SpeechSynthesisUtterance | null>(null);

  function hush() {
    saying.current = null;
    synth()?.cancel();
    quiet('voice', false);
  }
  useEffect(() => hush, []);

  function say(text: string) {
    hush();
    const sentence = new SpeechSynthesisUtterance(text);
    // only the language: which voice is up to the device, as a Mac lists joke voices as American too
    sentence.lang = lang;
    sentence.onend = sentence.onerror = () => {
      if (saying.current !== sentence) return;
      saying.current = null;
      quiet('voice', false);
    };
    saying.current = sentence;
    quiet('voice', true);
    synth()?.speak(sentence);
  }

  return { can: lang !== '', say, hush };
}
