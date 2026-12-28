'use client';
import type { Notes } from '@/lib/memo';
import { useCallback, useEffect, useRef, useState } from 'react';
import { noteKinds } from '../note-kinds';
import { keepMyNote, keepTutorNotes } from './actions';

const PAUSE = 1500;
const RETRY = 5000;

// the video room sits outside the notes, so they leave it a way to save them before the page changes
const savers = new Set<() => Promise<void>>();

/** Saves what is not saved yet. Never holds anyone back for more than 2 seconds. */
export const flushNotes = () => Promise.race([Promise.allSettled([...savers].map((save) => save())), new Promise((done) => setTimeout(done, 2000))]);

/** Saves by itself: after a pause in typing, on leaving the box, when the page is put away and when the class ends. */
function useAutosave<T>(first: T, send: (value: T) => Promise<{ error?: string }>) {
  const [value, setValue] = useState(first);
  const [status, setStatus] = useState('');
  const latest = useRef(first);
  const kept = useRef(first);
  const running = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sender = useRef(send);

  const save = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    const work = async () => {
      // one at a time, so that an older text can never land on top of a newer one
      while (latest.current !== kept.current) {
        const text = latest.current;
        setStatus('Saving…');
        let refusal: string | undefined;
        try {
          refusal = (await sender.current(text)).error;
        } catch {
          setStatus('Not saved yet. Trying again.');
          timer.current = setTimeout(() => void again.current(), RETRY);
          return;
        }
        // asking again would only be refused again; the text stays in the box
        if (refusal) return setStatus(`Not saved: ${refusal}`);
        kept.current = text;
        if (latest.current === text) setStatus('Saved');
      }
    };
    running.current ??= work().finally(() => {
      running.current = null;
    });
    return running.current;
  }, []);
  const again = useRef(save);

  useEffect(() => {
    const away = () => {
      if (document.visibilityState === 'hidden') void save();
    };
    savers.add(save);
    document.addEventListener('visibilitychange', away);
    return () => {
      savers.delete(save);
      document.removeEventListener('visibilitychange', away);
      void save();
    };
  }, [save]);

  const change = (next: T) => {
    latest.current = next;
    setValue(next);
    setStatus('');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), PAUSE);
  };
  return { value, change, save, status };
}

const Status = ({ children }: { children: string }) => (
  <p role="status" className="text-muted-foreground m-0 min-h-5 text-sm">{children}</p>
);

const hints: Record<keyof Notes, string> = {
  words: 'One on each line: boarding pass = thẻ lên máy bay',
  mistakes: 'One on each line: I go yesterday -> I went yesterday',
  practise: 'Past tenses, asking questions',
};

/** The tutor's notes, written while the class runs. Students read them after the class. */
export function TutorNotes({ meetingId, first }: { meetingId: string; first: Notes }) {
  const { value, change, save, status } = useAutosave(first, (notes) => keepTutorNotes(meetingId, notes));
  return (
    <div className="grid gap-3 p-1">
      <p className="text-muted-foreground m-0 text-sm">Students see these after the class.</p>
      {noteKinds.map(([name, label, Icon]) => (
        <label key={name} className="max-w-none!">
          <span className="flex items-center gap-2"><Icon aria-hidden="true" className="text-primary size-4" /> {label}</span>
          <textarea className="max-w-none!" rows={3} maxLength={2000} placeholder={hints[name]} value={value[name]} onChange={(e) => change({ ...value, [name]: e.target.value })} onBlur={() => void save()} />
        </label>
      ))}
      <Status>{status}</Status>
    </div>
  );
}

/** A student's own note; the same text waits in the logbook after the class. */
export function MyNotes({ meetingId, first }: { meetingId: string; first: string }) {
  const { value, change, save, status } = useAutosave(first, (text) => keepMyNote(meetingId, text));
  return (
    <div className="grid gap-2 p-1">
      <label className="max-w-none!">
        <span className="sr-only">My notes</span>
        <textarea className="max-w-none!" rows={8} maxLength={4000} placeholder="Only you can read this. You keep it after the class." value={value} onChange={(e) => change(e.target.value)} onBlur={() => void save()} />
      </label>
      <Status>{status}</Status>
    </div>
  );
}
