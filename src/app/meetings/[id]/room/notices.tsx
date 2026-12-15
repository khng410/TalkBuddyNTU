'use client';
import { Button } from '@/components/ui/button';
import { Bell, BellOff } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';

type Notice = { id: number; text: string };

let audio: AudioContext | undefined;
let last = 0;

const isMuted = () => localStorage.getItem('muted') === 'yes';
const onMuteChange = (changed: () => void) => {
  window.addEventListener('mute', changed);
  return () => window.removeEventListener('mute', changed);
};

/** A short soft tone, made here so there is no sound file to load. */
function beep() {
  // browsers allow no sound before the first click on the page
  if (!navigator.userActivation?.hasBeenActive) return;
  audio ??= new AudioContext();
  void audio.resume();
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;
  tone.frequency.value = 660;
  volume.gain.setValueAtTime(0.1, now);
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  tone.connect(volume).connect(audio.destination);
  tone.start(now);
  tone.stop(now + 0.3);
}

/** Shows a message in the room from anywhere on the page; `sound` for things the person did not do themselves. */
export function notify(text: string, sound = true) {
  window.dispatchEvent(new CustomEvent('notice', { detail: { text, sound } }));
}

export function Notices() {
  const [notices, setNotices] = useState<Notice[]>([]);
  // the server does not know what this browser chose, so it assumes sounds are on
  const muted = useSyncExternalStore(onMuteChange, isMuted, () => false);

  useEffect(() => {
    const show = (e: Event) => {
      const { text, sound } = (e as CustomEvent<{ text: string; sound: boolean }>).detail;
      const id = ++last;
      setNotices((all) => [...all, { id, text }]);
      setTimeout(() => setNotices((all) => all.filter((n) => n.id !== id)), 5000);
      if (sound && !isMuted()) beep();
    };
    window.addEventListener('notice', show);
    return () => window.removeEventListener('notice', show);
  }, []);

  const toggle = () => {
    localStorage.setItem('muted', muted ? 'no' : 'yes');
    window.dispatchEvent(new Event('mute'));
  };

  return (
    <>
      <Button variant="outline" size="icon-lg" className="in-class size-10 rounded-full" title={muted ? 'Turn sounds on' : 'Mute sounds'} aria-label={muted ? 'Turn sounds on' : 'Mute sounds'} onClick={toggle}>
        {muted ? <BellOff /> : <Bell />}
      </Button>
      <ul className="notices" role="status">
        {notices.map((n) => <li key={n.id}>{n.text}</li>)}
      </ul>
    </>
  );
}
