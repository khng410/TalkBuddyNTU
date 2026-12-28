'use client';
import { useEffect, useRef, useState } from 'react';
import { quiet } from './beat';

const finish = (recorder: MediaRecorder | null) => {
  if (recorder && recorder.state !== 'inactive') recorder.stop();
};

/**
 * Records the voice in the browser, to be played back there. Nothing is uploaded. One microphone at a time, given back on every
 * way out, with the music kept quiet. `max` stops it at that many seconds; `onOpen` tells when a microphone is asked for and when it is over.
 */
export function useRecorder({ max, onOpen, onRefused }: { max?: number; onOpen?: (open: boolean) => void; onRefused?: () => void } = {}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [sound, setSound] = useState('');
  // asking for the microphone can take a while, and a recorder hands over its sound late: each start has a number, and one that is
  // no longer the latest (cleared, or the page was left) may only close its own microphone
  const latest = useRef(0);
  const asking = useRef(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const listener = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const clock = setInterval(() => {
      const passed = Math.floor((Date.now() - started) / 1000);
      setSeconds(max ? Math.min(max, passed) : passed);
      if (max && passed >= max) finish(recorder.current);
    }, 500);
    return () => clearInterval(clock);
  }, [recording, max]);

  /** Closes the microphone and lets the music back in. */
  function release() {
    recorder.current?.stream.getTracks().forEach((t) => t.stop());
    recorder.current = null;
    analyser.current = null;
    void listener.current?.close();
    listener.current = null;
    asking.current = false;
    quiet('recording', false);
  }
  useEffect(() => () => {
    latest.current++;
    release();
  }, []);
  useEffect(() => () => {
    URL.revokeObjectURL(sound);
    quiet('playback', false); // a player taken away does not say that it stopped
  }, [sound]);

  async function start() {
    if (asking.current || recorder.current) return;
    const mine = ++latest.current;
    asking.current = true;
    quiet('recording', true);
    onOpen?.(true); // from the question on: nothing may hide a microphone about to open
    let mic: MediaStream | undefined;
    const close = () => mic?.getTracks().forEach((t) => t.stop());
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (mine !== latest.current) return close();
      const made = new MediaRecorder(mic);
      const parts: Blob[] = [];
      made.ondataavailable = (e) => parts.push(e.data);
      // the one way a recording ends: a tap, the limit, or the phone taking the microphone for a call
      made.onstop = () => {
        close();
        if (mine !== latest.current) return;
        release();
        setRecording(false);
        setSound(URL.createObjectURL(new Blob(parts, { type: made.mimeType })));
        onOpen?.(false);
      };
      made.start();
      recorder.current = made;
      asking.current = false;
      // only so the page can move with the voice; without it the recording works just the same
      try {
        listener.current = new AudioContext();
        // Safari starts it asleep when it is made after waiting for the microphone
        void listener.current.resume();
        analyser.current = listener.current.createAnalyser();
        listener.current.createMediaStreamSource(mic).connect(analyser.current);
      } catch {}
      setSeconds(0);
      setSound('');
      setRecording(true);
    } catch {
      close();
      if (mine !== latest.current) return;
      release();
      onOpen?.(false);
      onRefused?.();
    }
  }
  const stop = () => finish(recorder.current);
  /** Drops the sound, and whatever is being recorded or asked for. */
  function clear() {
    latest.current++;
    const open = asking.current || recorder.current;
    release();
    setRecording(false);
    setSeconds(0);
    setSound('');
    if (open) onOpen?.(false);
  }

  return { recording, seconds, sound, analyser, start, stop, clear };
}
