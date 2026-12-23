import { useSyncExternalStore } from 'react';

/** Whether this browser wants the class room's sounds off; the room's button and the Settings page share it. */
export const isMuted = () => localStorage.getItem('muted') === 'yes';

export function setMuted(on: boolean) {
  localStorage.setItem('muted', on ? 'yes' : 'no');
  window.dispatchEvent(new Event('mute'));
}

const watch = (changed: () => void) => {
  window.addEventListener('mute', changed);
  window.addEventListener('storage', changed); // changed in another tab
  return () => {
    window.removeEventListener('mute', changed);
    window.removeEventListener('storage', changed);
  };
};
// the server does not know what this browser chose, so it assumes sounds are on
export const useMuted = () => useSyncExternalStore(watch, isMuted, () => false);
