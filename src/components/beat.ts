'use client';
import { useEffect, useSyncExternalStore } from 'react';
import { levelAt } from '@/lib/songs';
import { useStill } from './still';

/**
 * What the music (music.tsx) is doing, for the scenes that move with it. The loudness was measured beforehand
 * (scripts/songs.mjs) instead of heard live: Safari's live listening can leave the sound silent after a screen lock.
 */
let audio: HTMLAudioElement | null = null;
let levels: Record<string, string> = {};

/** The player hands over its sound; from then on `file` in its data says which song it is. */
export const follow = (player: HTMLAudioElement | null) => void (audio = player);
let asked = false;
/** Loaded with the first song; without it the music plays and the sea stays calm. */
export function loadLevels() {
  if (asked) return;
  asked = true;
  import('@/lib/song-levels.json').then((m) => (levels = m.default), () => (asked = false));
}

/** How loud the music is now, 0 to 1. Callers hold still themselves. */
export const musicLevel = () => (audio && !audio.paused && audio.readyState > 2 ? levelAt(levels[audio.dataset.file ?? ''], audio.currentTime) : 0);

/** On <html>, so the CSS can bring out the headphones and the notes. */
export const setPlaying = (on: boolean) => void document.documentElement.toggleAttribute('data-music', on);
const watch = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributeFilter: ['data-music'] });
  return () => observer.disconnect();
};
export const usePlaying = () => useSyncExternalStore(watch, () => document.documentElement.hasAttribute('data-music'), () => false);

// the site may be open in another tab too, with its own music
const tabs = typeof window === 'undefined' || !window.BroadcastChannel ? null : new BroadcastChannel('hush');
/** Stops the music, here and in the site's other tabs. */
export const hush = () => {
  window.dispatchEvent(new Event('hush'));
  tabs?.postMessage('hush');
};
export function onHush(stop: () => void) {
  window.addEventListener('hush', stop);
  tabs?.addEventListener('message', stop);
  return () => {
    window.removeEventListener('hush', stop);
    tabs?.removeEventListener('message', stop);
  };
}

const reasons = new Set<string>();
/** Stops the music and keeps it off until the same `reason` is over: a microphone is open, a recording plays, or Gió speaks. */
export function quiet(reason: 'recording' | 'playback' | 'voice', on: boolean) {
  if (!on) return void reasons.delete(reason);
  reasons.add(reason);
  hush();
}
export const isQuiet = () => reasons.size > 0;

/**
 * Moves what is marked inside `box` with the music: data-swell="0.8" grows up to 1.8 times as high, data-lift="6" rises up to 6px,
 * data-fill is water filling its box. Written to those elements alone, so the rest of the page is not styled again.
 */
export function useBeat(box: React.RefObject<HTMLElement | null>) {
  const playing = usePlaying();
  const still = useStill();
  useEffect(() => {
    const root = box.current;
    if (!root || !playing || still) return;
    const swells = [...root.querySelectorAll<HTMLElement>('[data-swell]')];
    const lifts = [...root.querySelectorAll<HTMLElement>('[data-lift]')];
    const fills = [...root.querySelectorAll<HTMLElement>('[data-fill]')];
    let level = 0, frame = 0, last = 0, seen = true;
    const view = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    view.observe(root);
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!seen || now - last < 32) return;
      last = now;
      level += (musicLevel() - level) * 0.25;
      for (const el of swells) el.style.scale = `1 ${(1 + level * Number(el.dataset.swell)).toFixed(3)}`;
      for (const el of lifts) el.style.translate = `0 ${(-level * Number(el.dataset.lift)).toFixed(1)}px`;
      for (const el of fills) el.style.translate = `0 ${(75 - level * 60).toFixed(1)}%`;
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      view.disconnect();
      // back to rest, eased by the transition in globals.css
      for (const el of swells) el.style.scale = '';
      for (const el of [...lifts, ...fills]) el.style.translate = '';
    };
  }, [box, playing, still]);
}
