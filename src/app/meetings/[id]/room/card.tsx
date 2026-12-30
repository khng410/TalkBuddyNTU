'use client';
import { useT } from '@/components/lang';
import { turnLength } from '@/lib/room-clock';
import { Button } from '@/components/ui/button';
import type { RoomState } from '@/lib/room';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Deal } from './actions';
import { useMic } from './mic';
import { usePresence } from './presence';
import { useNow } from './use-now';

/** The question on show and whose turn it is. */
export function SpeakingCard({ state, busy, sign, className = '' }: { state: RoomState; busy?: boolean; sign?: (how: 'help' | 'pass') => void; className?: string }) {
  const t = useT();
  const { card, speaker } = state;
  const mine = !state.host && state.yourTurn;
  const told = state.host ? state.sign : null;
  const mic = useMic();
  const helpAsked = !state.host && state.helpAsked;
  const box = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLParagraphElement>(null);
  const pressed = useRef<'help' | 'pass' | null>(null);
  // the pressed button goes away, so the keyboard is given a place to go on from
  useEffect(() => {
    if (pressed.current === 'help' && helpAsked) answer.current?.focus();
    else if (pressed.current === 'pass' && !mine) box.current?.focus();
    else return;
    pressed.current = null;
  }, [helpAsked, mine]);
  const press = (how: 'help' | 'pass') => {
    pressed.current = how;
    sign?.(how);
  };
  // the live region stays on the page while empty, so that a new card is read out
  return (
    <div ref={box} tabIndex={-1} aria-live="polite" className={`outline-none ${className}`}>
      {(card || speaker) && (
        <section aria-label={t('Speaking card', 'Thẻ nói')} className={`room-card bg-card mb-3 rounded-2xl border p-3 shadow-sm ${mine ? 'room-turn border-cta ring-cta ring-2' : ''}`}>
          {speaker && (
            <p className={`m-0 mb-1.5 inline-block rounded-full px-3 py-0.5 text-sm font-bold ${told === 'pass' ? 'bg-secondary text-secondary-foreground' : 'bg-cta text-cta-foreground'}`}>
              {mine ? t('Your turn!', 'Đến lượt bạn!') : told === 'pass' ? t(`${speaker} passed. Choose the next speaker.`, `${speaker} nhường lượt. Hãy chọn người nói tiếp theo.`) : told === 'help' ? t(`${speaker}’s turn: would like help`, `Lượt của ${speaker}: cần giúp đỡ`) : t(`${speaker}’s turn`, `Lượt của ${speaker}`)}
            </p>
          )}
          {mine && !state.host && mic && !mic.on && (
            <p className="m-0 mb-1.5 flex flex-wrap items-center gap-2 font-semibold">
              {state.micAllowed ? (
                <>
                  {t('Your microphone is off.', 'Micro của bạn đang tắt.')}
                  <Button className="h-11 rounded-full px-4 font-bold" onClick={mic.turnOn}>{t('Turn my mic on', 'Bật micro')}</Button>
                </>
              ) : (
                t('The tutor turned your microphone off.', 'Trợ giảng đã tắt micro của bạn.')
              )}
            </p>
          )}
          {card && <p className="m-0 text-lg font-bold wrap-anywhere" lang={card.starters.length ? 'en' : undefined}>{card.question}</p>}
          {!!card?.starters.length && (
            <ul lang="en" className="text-muted-foreground m-0 mt-1 flex list-none flex-wrap gap-x-4 p-0 text-sm">
              {card.starters.map((s) => (
                <li key={s}>“{s}”</li>
              ))}
            </ul>
          )}
          {mine && !state.host && sign && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {state.helpAsked ? (
                <p ref={answer} tabIndex={-1} className="m-0 text-sm font-semibold outline-none">{t('Your tutor knows you would like help.', 'Trợ giảng đã biết bạn cần giúp đỡ.')}</p>
              ) : (
                <Button variant="outline" className="h-11 rounded-full px-4 font-bold" disabled={busy} onClick={() => press('help')}>{t('Help me', 'Giúp mình với')}</Button>
              )}
              <Button variant="ghost" className="h-11 rounded-full px-4 font-bold" disabled={busy} onClick={() => press('pass')}>{t('Pass this time', 'Nhường lượt')}</Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

const tall = 'h-11 rounded-full px-4 font-bold';

/** The tutor's buttons: the next speaker always in sight, the questions behind a button, so that the chat keeps its height. */
export function CardControls({ state, busy, deal, ready, questions }: { state: RoomState; busy: boolean; deal: (d: Deal) => void; ready: boolean; questions: string[] }) {
  const t = useT();
  const present = usePresence();
  const now = useNow();
  const turnAt = state.host && state.sign !== 'pass' ? state.turnAt : null;
  const [question, setQuestion] = useState('');
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // something in the list was used, so the keyboard goes back to the button once the list has closed
  const used = useRef(false);
  const showing = state.card?.question;
  // closes when what is on show has changed, not on the press: after a refusal the list and the typed text stay
  const onShow = showing ?? (state.speaker ? 'turn' : '');
  const [before, setBefore] = useState(onShow);
  if (before !== onShow) {
    setBefore(onShow);
    setOpen(false);
    if (question.trim() === showing) setQuestion('');
  }
  useEffect(() => {
    if (open || !used.current) return;
    used.current = false;
    // not for someone who went on to the chat or the notes while the answer was on its way
    const at = document.activeElement;
    if (!at || at === document.body || list.current?.contains(at)) opener.current?.focus();
  }, [open]);
  const use = (d: Deal) => {
    used.current = true;
    if (d.type === 'own' && d.question.trim() === showing) {
      setQuestion('');
      setOpen(false);
      // sent even while another is on its way: they arrive in order, so the last one pressed is the one on show
    } else deal(d);
  };
  return (
    <section
      className="room-dealer bg-card mb-3 rounded-2xl border p-3 shadow-sm"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        used.current = true;
        setOpen(false);
      }}
    >
      <h2 className="sr-only">{t('Speaking card', 'Thẻ nói')}</h2>
      {turnAt && now !== null && <p className="text-muted-foreground m-0 mb-2 text-sm tabular-nums">{t('This turn:', 'Lượt này:')} {turnLength(turnAt, now)}</p>}
      <div className="flex gap-2">
        <Button className={`bg-cta text-cta-foreground hover:bg-cta/85 min-w-0 flex-1 ${tall}`} disabled={busy} onClick={() => deal({ type: 'next', present })}>{t('Next speaker', 'Người tiếp theo')}</Button>
        <Button ref={opener} variant="outline" className={tall} aria-expanded={open} aria-controls="room-questions" onClick={() => setOpen(!open)}>
          {t('Questions', 'Câu hỏi')} <ChevronDown aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </Button>
      </div>
      <div ref={list} id="room-questions" hidden={!open} className="mt-3">
        {questions.length > 0 && (
          <ul aria-label={t('Class questions', 'Câu hỏi của lớp')} className="m-0 grid max-h-48 list-none gap-1 overflow-y-auto p-0">
            {questions.map((q) => (
              <li key={q}>
                <button type="button" aria-pressed={showing === q} onClick={() => use({ type: 'own', question: q })} className={`focus-visible:ring-ring/50 min-h-11 w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-sm font-semibold wrap-anywhere outline-none focus-visible:ring-3 focus-visible:ring-inset ${showing === q ? 'bg-accent border-primary' : 'hover:bg-muted'}`}>
                  {/* a long one shows in full on the card */}
                  <span className="line-clamp-2">{q}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="m-0 mt-2 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            use({ type: 'own', question });
          }}
        >
          <input className="min-h-11 min-w-0 flex-1" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} required aria-label={t('Your own question', 'Câu hỏi của bạn')} placeholder={ready ? t('Or type your own question', 'Hoặc tự nhập câu hỏi') : t('Type your question', 'Nhập câu hỏi của bạn')} />
          <Button type="submit" variant="outline" className={tall} disabled={busy}>{t('Show', 'Chiếu')}</Button>
        </form>
        {(ready || state.card || state.speaker) && (
          <div className="mt-2 flex justify-between gap-2">
            {ready && <Button variant="outline" className={tall} disabled={busy} onClick={() => use({ type: 'new' })}>{t('New card', 'Thẻ mới')}</Button>}
            {(state.card || state.speaker) && <Button variant="ghost" className={`ml-auto ${tall}`} disabled={busy} onClick={() => use({ type: 'clear' })}>{t('Clear', 'Xóa')}</Button>}
          </div>
        )}
      </div>
    </section>
  );
}
