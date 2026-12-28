'use client';
import { createSaver, type SaveStatus } from '@/lib/autosave';
import type { Notes } from '@/lib/memo';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { noteKinds } from '../note-kinds';
import { keepMyNote, keepTutorNotes } from './actions';

// the video room sits outside the notes, so they leave it a way to save them before the page changes
const open = new Set<{ save: () => Promise<void>; unsaved: () => boolean }>();

export const unsavedNotes = () => [...open].some((box) => box.unsaved());

/** Saves what is not saved yet and says whether all of it is. Never holds anyone back for more than 2 seconds. */
export async function flushNotes() {
  await Promise.race([Promise.allSettled([...open].map((box) => box.save())), new Promise((done) => setTimeout(done, 2000))]);
  return !unsavedNotes();
}

/** Saves by itself: after a pause in typing, on leaving the box, when the page is put away and when the class ends. */
function useAutosave<T>(first: T, send: (value: T, known: T[]) => Promise<{ error?: string }>) {
  const router = useRouter();
  const [value, setValue] = useState(first);
  const [status, setStatus] = useState<SaveStatus>({ text: '', problem: false });
  const [saver] = useState(() => createSaver(first, send, setStatus));

  useEffect(() => {
    const away = () => {
      if (document.visibilityState === 'hidden') void saver.save();
    };
    // the browser asks before it closes or reloads a page with words that are not saved
    const closing = (e: BeforeUnloadEvent) => {
      if (saver.unsaved()) e.preventDefault();
    };
    open.add(saver);
    document.addEventListener('visibilitychange', away);
    window.addEventListener('beforeunload', closing);
    return () => {
      open.delete(saver);
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('beforeunload', closing);
      // Back shows pages as they were first loaded; without this it would bring the old notes back, to be saved over the new
      void saver.save().then(() => {
        if (saver.wrote()) router.refresh();
      });
    };
  }, [saver, router]);

  // Back shows the page as it was first loaded, and the newer text follows
  useEffect(() => {
    saver.adopt(first, setValue);
  }, [saver, first]);

  const change = (next: T) => {
    setValue(next);
    saver.change(next);
  };
  return { value, change, save: () => void saver.save(), status };
}

/** Seen always; read out only when something is wrong, or a screen reader would speak at every pause. */
const Status = ({ status }: { status: SaveStatus }) => (
  <>
    <p aria-hidden={status.problem} className={`m-0 min-h-5 text-sm ${status.problem ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>{status.text}</p>
    <p role="alert" className="sr-only">{status.problem ? status.text : ''}</p>
  </>
);

const hints: Record<keyof Notes, string> = {
  words: 'One on each line: boarding pass = thẻ lên máy bay',
  mistakes: 'One on each line: I go yesterday -> I went yesterday',
  practise: 'Past tenses, asking questions',
};

/** The tutor's notes, written while the class runs. Students read them after the class. */
export function TutorNotes({ meetingId, first }: { meetingId: string; first: Notes }) {
  const { value, change, save, status } = useAutosave(first, (notes, known) => keepTutorNotes(meetingId, notes, known));
  return (
    <div className="grid gap-3 p-1">
      <p className="text-muted-foreground m-0 text-sm">Students see these after the class. When you share your screen, share one window only: your notes, and who asks for help or passes, are on this page.</p>
      {noteKinds.map(([name, label, Icon]) => (
        <label key={name} className="max-w-none!">
          <span className="flex items-center gap-2"><Icon aria-hidden="true" className="text-primary size-4" /> {label}</span>
          <textarea className="max-w-none!" rows={3} maxLength={2000} placeholder={hints[name]} value={value[name]} onChange={(e) => change({ ...value, [name]: e.target.value })} onBlur={save} />
        </label>
      ))}
      <Status status={status} />
    </div>
  );
}

/** A student's own note; the same text waits in the logbook after the class. */
export function MyNotes({ meetingId, first, rows = 8, hint = 'Only you can read this. You keep it after the class.' }: { meetingId: string; first: string; rows?: number; hint?: string }) {
  const { value, change, save, status } = useAutosave(first, (text, known) => keepMyNote(meetingId, text, known));
  return (
    <div className="grid gap-2 p-1">
      <label className="max-w-none!">
        <span className="sr-only">My notes</span>
        <textarea className="max-w-none!" rows={rows} maxLength={4000} placeholder={hint} value={value} onChange={(e) => change(e.target.value)} onBlur={save} />
      </label>
      <Status status={status} />
    </div>
  );
}
