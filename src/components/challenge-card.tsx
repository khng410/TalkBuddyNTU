'use client';
import type { T } from '@/lib/lang';
import { useT } from '@/components/lang';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react';
import { printFont } from '@/app/print-font';
import { challengeAction, type Outcome } from '@/app/events/actions';
import { CARDS } from '@/lib/cards';
import type { Question, Task } from '@/lib/challenge';
import { quiet } from './beat';
import { InkSea } from './ink-sea';
import { ShareWin } from './share-win';

/** How long one has to speak for the tick. */
const SPEAK_SECONDS = 30;
const LEVEL_KEY = 'speak-level';
/** The level chosen last time, on this device; the server, which cannot know it, draws B1. */
const useSavedLevel = () => useSyncExternalStore(() => () => {}, () => localStorage.getItem(LEVEL_KEY) ?? 'B1', () => 'B1');
const NONE: number[] = [];

/** Seven seals: a wave pressed for each tick, the treasure last. The words above say the same. */
function Seals({ ticks }: { ticks: number }) {
  return (
    <ol aria-hidden="true" className="m-0 mt-2 flex list-none gap-1.5 p-0">
      {Array.from({ length: 7 }, (_, i) => (
        <li key={i} className={`ink-seal ${i < ticks ? 'ink-seal-on' : ''} ${i === 6 ? 'ink-seal-last' : ''}`} lang="ja">
          {i < ticks ? '波' : i === 6 ? '宝' : i + 1}
        </li>
      ))}
    </ol>
  );
}

/** The page's one scene: what to do above, the sea with its big button, and what follows under it. */
function Scene({ top, action, under, analyser }: { top?: React.ReactNode; action?: React.ReactNode; under?: React.ReactNode; analyser?: React.RefObject<AnalyserNode | null> }) {
  return (
    <>
      {top && <div className="grid justify-items-start gap-3 px-5 pt-4">{top}</div>}
      <div className={`relative ${action ? 'h-64' : 'h-40'}`}>
        <InkSea analyser={analyser} />
        {action && <div className="absolute bottom-6 left-1/2 -translate-x-1/2">{action}</div>}
      </div>
      {under && <div className="ink-deep grid justify-items-center gap-2 px-5 pt-3 pb-1 text-center">{under}</div>}
    </>
  );
}

/** Records in the browser, plays back, and only then offers the tick. Nothing is uploaded. */
function Speak({ day, onDone, onRefused, onRecording, busy, micOff }: { day: number; onDone: () => void; onRefused: () => void; onRecording: (on: boolean) => void; busy: boolean; micOff: boolean }) {
  const t = useT();
  const saved = useSavedLevel();
  const [chosen, setLevel] = useState('');
  const level = chosen || (saved in CARDS ? saved : 'B1');
  const [seconds, setSeconds] = useState(0);
  const [recording, setRecording] = useState(false);
  const [sound, setSound] = useState('');
  const [used, setUsed] = useState<string[]>([]);
  const recorder = useRef<MediaRecorder | null>(null);
  const listener = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const card = CARDS[level][day % CARDS[level].length];

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const clock = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(clock);
  }, [recording]);
  // leaving the page gives the microphone back
  // asking for the microphone can take a while: a second tap, or leaving the page, must not leave one open
  const asking = useRef(false);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
      quiet('recording', false);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
      listener.current?.close();
    };
  }, []);
  useEffect(() => () => {
    URL.revokeObjectURL(sound);
    quiet('playback', false); // a player taken away does not say that it stopped
  }, [sound]);

  async function start() {
    if (asking.current) return;
    asking.current = true;
    quiet('recording', true);
    onRecording(true); // from the question on: the quiz must not hide a microphone about to open
    let stream: MediaStream | undefined;
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream = mic;
      if (!here.current) return mic.getTracks().forEach((t) => t.stop());
      const made = new MediaRecorder(mic);
      const parts: Blob[] = [];
      made.ondataavailable = (e) => parts.push(e.data);
      made.onstop = () => {
        mic.getTracks().forEach((t) => t.stop());
        setSound(URL.createObjectURL(new Blob(parts, { type: made.mimeType })));
      };
      recorder.current = made;
      made.start();
      // only so the sea can move with the voice; without it the recording works just the same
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
      stream?.getTracks().forEach((t) => t.stop());
      quiet('recording', false);
      onRecording(false);
      onRefused();
    } finally {
      asking.current = false;
    }
  }
  const stop = () => {
    recorder.current?.stop();
    analyser.current = null;
    listener.current?.close();
    listener.current = null;
    quiet('recording', false);
    setRecording(false);
    onRecording(false);
  };
  /** Another level is another card, so what was said about the old one is dropped. */
  const choose = (next: string) => {
    localStorage.setItem(LEVEL_KEY, next);
    setLevel(next);
    setSound('');
    setUsed([]);
  };
  const words = card.question.split(' ');
  // the question inks in over the 30 seconds, so it shows how far there is to go
  const inked = recording || sound ? Math.ceil(Math.min(1, seconds / SPEAK_SECONDS) * words.length) : 0;
  const short = sound !== '' && seconds < SPEAK_SECONDS;
  const tooShort = t(`That was ${seconds} seconds. Speak for at least ${SPEAK_SECONDS}.`, `Bạn mới nói ${seconds} giây. Hãy nói ít nhất ${SPEAK_SECONDS} giây.`);

  return (
    <Scene
      analyser={analyser}
      top={
        <>
          <p className="ink-line m-0" lang="en">
            {words.map((w, i) => <span key={i} className={i < inked ? 'ink-wet' : undefined}>{w} </span>)}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('Ways to start your answer', 'Gợi ý mở đầu câu trả lời')}>
            {card.starters.map((s) => (
              <button key={s} data-slot="button" type="button" lang="en" className="ink-chip" aria-pressed={used.includes(s)}
                onClick={() => setUsed((was) => (was.includes(s) ? was.filter((u) => u !== s) : [...was, s]))}>
                {s}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            {t('Level', 'Trình độ')}
            <select value={level} disabled={recording} onChange={(e) => choose(e.target.value)}>
              {Object.keys(CARDS).map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        </>
      }
      action={
        <button data-slot="button" type="button" className="ink-big" onClick={recording ? stop : start}>
          {recording ? (
            <span>{t('Stop', 'Dừng')}<small className="block tabular-nums">{t(`${Math.min(seconds, SPEAK_SECONDS)} of ${SPEAK_SECONDS} s`, `${Math.min(seconds, SPEAK_SECONDS)}/${SPEAK_SECONDS} giây`)}</small></span>
          ) : sound ? t('Again', 'Nói lại') : t('Speak', 'Nói')}
        </button>
      }
      under={
        <>
          {sound && <audio controls onPlay={() => quiet('playback', true)} onPause={() => quiet('playback', false)} src={sound} className="w-full max-w-sm" />}
          {sound && !short && <button data-slot="button" type="button" className="ink-btn" disabled={busy} onClick={onDone}>{t('Get my tick', 'Nhận dấu')}</button>}
          {/* always here, or a screen reader may not read what is put in it */}
          <p role="status" className={short ? 'm-0' : 'sr-only'}>
            {short ? tooShort : recording ? t('Recording.', 'Đang ghi âm.') : sound ? t('Recording ready. You can get your tick.', 'Đã ghi âm xong. Bạn có thể nhận dấu.') : ''}
          </p>
          {micOff ? <p role="alert" className="m-0">{t('Your microphone is blocked. Allow it in the browser, or do the quiz instead.', 'Micro của bạn đang bị chặn. Hãy cho phép trong trình duyệt, hoặc làm câu hỏi thay thế.')}</p>
            : !recording && !sound && <p className="m-0 text-sm">{t('Tap the water. Tap Speak and talk for 30 seconds.', 'Chạm vào mặt nước cho vui. Bấm Nói và nói trong 30 giây.')}</p>}
        </>
      }
    />
  );
}

function Quiz({ questions, wrong, onDone, busy }: { questions: Question[]; wrong: number[]; onDone: (answers: string[]) => void; busy: boolean }) {
  const t = useT();
  // a mark goes as soon as its answer is changed
  const [changed, setChanged] = useState(NONE);
  const marked = wrong.filter((i) => !changed.includes(i));
  const form = useRef<HTMLFormElement>(null);
  // after a check, take the reader to the first wrong one, which may be off the screen
  useEffect(() => {
    if (wrong.length) form.current?.querySelector<HTMLInputElement>(`input[name="q${wrong[0]}"]`)?.focus();
  }, [wrong]);

  return (
    <form ref={form} className="m-0 grid justify-items-start gap-4" onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      setChanged(NONE);
      onDone(questions.map((_, i) => String(data.get(`q${i}`))));
    }}>
      {questions.map((q, i) => (
        <fieldset key={q.text} lang="en" className="m-0 grid w-full gap-1 border-0 p-0" aria-describedby={marked.includes(i) ? `q${i}-wrong` : undefined}
          onChange={() => setChanged((was) => [...was, i])}>
          <legend className="mb-1 p-0 font-semibold">{q.text}</legend>
          {q.options.map((o) => (
            <label key={o} className="flex min-h-11 cursor-pointer items-center gap-2">
              <input type="radio" name={`q${i}`} value={o} required className="scroll-my-24" /> {o}
            </label>
          ))}
          {marked.includes(i) && <p id={`q${i}-wrong`} lang={t.lang} className="ink-wrong m-0 text-sm font-semibold">{t('Not this one. Try again.', 'Chưa đúng. Thử lại nhé.')}</p>}
        </fieldset>
      ))}
      <p role="alert" className={marked.length ? 'ink-wrong m-0 font-semibold' : 'sr-only'}>
        {marked.length > 0 && t(`${marked.length} of 3 answers ${marked.length === 1 ? 'is' : 'are'} not right yet.`, `${marked.length}/3 câu trả lời chưa đúng.`)}
      </p>
      <button data-slot="button" type="submit" className="ink-btn" disabled={busy}>{t('Check my answers', 'Kiểm tra câu trả lời')}</button>
    </form>
  );
}

const titleOf = (task: Task, t: T) =>
  ({ speak: t('Speak for 30 seconds', 'Nói trong 30 giây'), quiz: t('Answer 3 questions', 'Trả lời 3 câu hỏi'), book: t('Book a class today', 'Đặt một lớp hôm nay') })[task];

export function ChallengeCard({ task, day, ticks, done, booked, questions }: { task: Task; day: number; ticks: number; done: boolean; booked: boolean; questions: Question[] }) {
  const t = useT();
  const [recording, setRecording] = useState(false);
  const [instead, setInstead] = useState(false);
  const [micOff, setMicOff] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const [busy, start] = useTransition();
  const showing = instead ? 'quiz' : task;
  const send = (attempt: Parameters<typeof challengeAction>[0]) =>
    start(async () => {
      try {
        setOutcome(await challengeAction(attempt));
      } catch {
        setOutcome({ error: t('That did not reach us. Check your connection and try again.', 'Chưa gửi được. Bạn kiểm tra kết nối rồi thử lại nhé.') });
      }
    });
  const stamped = outcome && 'gift' in outcome ? outcome : null;

  return (
    <section id="challenge" className="ink-paper relative scroll-mt-24">
      <header className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="m-0 text-lg font-bold tabular-nums">{t(`Today’s challenge · ${ticks} of 7`, `Thử thách hôm nay · ${ticks}/7`)}</h2>
          <Seals ticks={ticks} />
          <p className="ink-muted m-0 mt-2 text-sm">
            {ticks >= 7
              ? t('All 7 ticks are in, but there is no new legendary item for you yet. It comes with your next challenge after one is added.', 'Bạn đã đủ 7 dấu, nhưng hiện chưa có vật phẩm huyền thoại mới cho bạn. Quà sẽ đến cùng thử thách kế tiếp sau khi có vật phẩm mới.')
              : t('7 ticks give you a random legendary item. One a day; missing a day costs nothing.', 'Đủ 7 dấu, bạn nhận một vật phẩm huyền thoại ngẫu nhiên. Mỗi ngày một dấu; bỏ lỡ một ngày không mất gì.')}
          </p>
        </div>
        {/* "a line a day", on a red slip */}
        <span lang="ja" aria-hidden="true" className="ink-slip">毎日の一句</span>
      </header>
      <div role="status" className={stamped || (outcome && 'error' in outcome) ? 'px-5 pt-3' : 'sr-only'}>
        {stamped && !stamped.gift && t('Stamped. Your tick is in.', 'Đã đóng dấu cho hôm nay.')}
        {stamped?.gift && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold">
            <p className="m-0">{t(`You got ${stamped.gift.name}!`, `Bạn nhận được ${stamped.gift.name}!`)} <Link href="/profile" className="inline-block py-2 underline underline-offset-2">{t('Wear it on your profile', 'Dùng ở trang hồ sơ')}</Link></p>
            <ShareWin itemId={stamped.gift.id} name={stamped.gift.name} win="challenge" look={`${printFont(t.lang)} ink ink-theme`} />
          </div>
        )}
        {outcome && 'error' in outcome && <p className="ink-wrong m-0 font-semibold">{outcome.error}</p>}
      </div>
      {stamped && (
        <div aria-hidden="true" className="ink-hanko">
          <span lang="ja">{stamped.gift ? '宝' : '合格'}</span>
          <span>{stamped.gift ? t('Yours!', 'Của bạn!') : t(`${ticks} of 7`, `${ticks}/7`)}</span>
        </div>
      )}
      {done ? (
        <Scene top={<p className="ink-line ink-wet m-0">{t('Done for today. Come back tomorrow.', 'Hôm nay xong rồi. Mai bạn quay lại nhé.')}</p>} />
      ) : (
        <>
          <h3 className="m-0 px-5 pt-3 text-base">{titleOf(showing, t)}</h3>
          {/* hidden, not removed, so a recording is still there on the way back */}
          {task === 'speak' && (
            <div hidden={instead}>
              <Speak day={day} busy={busy} micOff={micOff} onDone={() => send({ task: 'speak' })} onRefused={() => setMicOff(true)} onRecording={setRecording} />
            </div>
          )}
          {showing === 'quiz' && <Scene top={<Quiz questions={questions} busy={busy} wrong={outcome && 'wrong' in outcome ? outcome.wrong : NONE} onDone={(answers) => send({ task: 'quiz', answers })} />} />}
          {showing === 'book' && (
            <Scene
              top={<p className="ink-line ink-wet m-0">{booked ? t('You booked a class today.', 'Hôm nay bạn đã đặt một lớp.') : t('Book a seat, then come back for your tick.', 'Đặt một chỗ, rồi quay lại nhận dấu.')}</p>}
              action={booked
                ? <button data-slot="button" type="button" className="ink-big" disabled={busy} onClick={() => send({ task: 'book' })}>{t('Get my tick', 'Nhận dấu')}</button>
                : <Link href="/meetings" data-slot="button" className="ink-big">{t('Find a class', 'Tìm lớp')}</Link>}
            />
          )}
          {task !== 'quiz' && (
            <div className="ink-deep grid justify-items-center px-5">
              <button data-slot="button" type="button" className="min-h-11 cursor-pointer underline underline-offset-4 disabled:opacity-50" disabled={recording} onClick={() => { setInstead(!instead); setOutcome(undefined); }}>
                {instead ? `${t('Back to', 'Quay lại')} “${titleOf(task, t)}”` : t('Do the quiz instead', 'Trả lời câu hỏi thay thế')}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
