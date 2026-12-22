import { useSyncExternalStore } from 'react';

type Mic = { on: boolean; turnOn: () => void } | null;

// the card sits outside the video room, so the room leaves its microphone here for it
let mic: Mic = null;
const watchers = new Set<() => void>();

export function setMic(next: Mic) {
  mic = next;
  watchers.forEach((w) => w());
}

export const useMic = () =>
  useSyncExternalStore(
    (changed) => {
      watchers.add(changed);
      return () => watchers.delete(changed);
    },
    () => mic,
    () => null,
  );
