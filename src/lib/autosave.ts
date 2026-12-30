import { EN, type T as Words } from './lang';

/** How long typing must stop before a save, and how long to wait after a lost connection. */
export const PAUSE = 1500;
export const RETRY = 5000;

export type SaveStatus = { text: string; problem: boolean };

/**
 * Saves a text by itself. One save at a time, so an older text can never land on top of a newer one.
 * `words` is asked at each message, since the language can change while the box is open.
 * `send` also gets the texts the server may hold if nobody else has written: the last one it confirmed, and any sent without an answer.
 */
export function createSaver<T>(first: T, send: (value: T, known: T[]) => Promise<{ error?: string }>, onStatus: (status: SaveStatus) => void, words: () => Words = () => EN) {
  let start = first;
  let latest = first;
  let known = [first];
  let kept = first;
  let running: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function work() {
    while (latest !== kept) {
      const value = latest;
      onStatus({ text: words()('Saving…', 'Đang lưu…'), problem: false });
      let refusal: string | undefined;
      try {
        refusal = (await send(value, known)).error;
      } catch {
        // it may have arrived all the same, with only the answer lost
        if (!known.includes(value)) known = [...known.slice(-9), value];
        onStatus({ text: words()('Not saved yet. Trying again.', 'Chưa lưu được. Đang thử lại.'), problem: true });
        timer = setTimeout(() => void save(), RETRY);
        return;
      }
      // asking again would only be refused again; the text stays in the box
      if (refusal) return onStatus({ text: words()(`Not saved: ${refusal}`, `Chưa lưu: ${refusal}`), problem: true });
      kept = value;
      known = [value];
      if (latest === value) onStatus({ text: words()('Saved', 'Đã lưu'), problem: false });
    }
  }

  function save(): Promise<void> {
    clearTimeout(timer);
    running ??= work().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    save,
    unsaved: () => latest !== kept,
    /** whether anything typed here has been saved */
    wrote: () => kept !== start,
    /** Takes the text the server now holds, unless this box was written in; `show` then puts it in the box. */
    adopt(value: T, show: (value: T) => void) {
      if (latest !== kept || kept !== start) return;
      start = latest = kept = value;
      known = [value];
      show(value);
    },
    change(value: T) {
      latest = value;
      onStatus({ text: '', problem: false });
      clearTimeout(timer);
      timer = setTimeout(() => void save(), PAUSE);
    },
  };
}
