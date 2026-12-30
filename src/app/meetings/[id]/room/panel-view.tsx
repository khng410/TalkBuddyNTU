'use client';
import { useT } from '@/components/lang';
import { ConfirmDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { HostAction } from '@/lib/host-actions';
import type { RoomState } from '@/lib/room';
import { Hand, Lock, LockOpen, Mic, MicOff, MonitorOff, MonitorUp, UserX, Video, VideoOff } from 'lucide-react';
import { useState } from 'react';
import type { Deal } from './actions';
import { colourOf, initial } from './avatar';
import { CardControls, SpeakingCard } from './card';
import { Strip } from './strip';
import { NewMessages, RoomTab } from './tab';
import { RoomTitle } from './title';

type Props = {
  title: string;
  tier?: number;
  state: Extract<RoomState, { host: true }>;
  locked: boolean;
  screenShare: boolean;
  micsOff: boolean;
  camerasOff: boolean;
  busy: boolean;
  error: string;
  act: (action: HostAction) => void;
  deal: (d: Deal) => void;
  /** there are ready cards for this class's language */
  ready?: boolean;
  /** what the students were asked to prepare */
  questions: string[];
  /** the sounds button and the pop-up notices */
  tools: React.ReactNode;
  stage: React.ReactNode;
  startsAt: string;
  minutes: number;
  chat: React.ReactNode;
  notes: React.ReactNode;
  messages: number;
};

// something switched off looks off, so the state is read from the button and not worked out from its label
const off = 'border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive dark:border-destructive/50 dark:bg-destructive/20';

/** The tutor's room: what concerns the class in the top bar, what concerns people beside the video. */
export function TutorView({ title, tier, state, locked, screenShare, micsOff, camerasOff, busy, error, act, deal, ready = true, questions, tools, stage, startsAt, minutes, chat, notes, messages }: Props) {
  const t = useT();
  const [tab, setTab] = useState<'chat' | 'people' | 'notes'>('chat');
  const [asking, setAsking] = useState<{ title: string; label: string; action: HostAction } | null>(null);
  // how many messages there were when the chat was last in sight
  const [seen, setSeen] = useState(0);
  // hands up come first, the longest-waiting at the top
  const students = [...state.students].sort((a, b) => Number(!a.handRaisedAt) - Number(!b.handRaisedAt) || (a.handRaisedAt ?? '').localeCompare(b.handRaisedAt ?? ''));
  const hands = students.filter((s) => s.handRaisedAt).length;

  const show = (next: typeof tab) => {
    if (next !== tab) setSeen(messages);
    setTab(next);
  };

  const everyone = (label: string, isOff: boolean, Icon: typeof Mic, IconOff: typeof Mic, action: HostAction, does: string) => (
    <Button variant="outline" className={`h-auto flex-1 flex-col gap-0.5 rounded-xl py-2 ${isOff ? off : ''}`} disabled={busy} title={does} aria-label={does} onClick={() => act(action)}>
      {isOff ? <IconOff className="size-5" /> : <Icon className="size-5" />}
      <span className="text-xs font-bold">{label}</span>
      <span className="text-[0.7rem] opacity-80">{isOff ? t('Off', 'Đã tắt') : t('Allowed', 'Cho phép')}</span>
    </Button>
  );

  const one = (does: string, Icon: typeof Mic, action: HostAction, className = '', ask?: string) => (
    <Button
      variant="outline"
      size="icon-lg"
      className={className}
      disabled={busy}
      title={does}
      aria-label={does}
      onClick={() => {
        if (ask) setAsking({ title: ask, label: t('Remove', 'Đưa ra'), action });
        else act(action);
      }}
    >
      <Icon />
    </Button>
  );

  const tabButton = (name: typeof tab, label: React.ReactNode) => (
    <RoomTab on={tab === name} onClick={() => show(name)}>{label}</RoomTab>
  );

  return (
    <>
      <div className="room-bar">
        <RoomTitle title={title} tier={tier} />
        <Strip studentIds={students.map((s) => s.id)} startsAt={startsAt} minutes={minutes} />
        {tools}
        <Button variant="outline" className={`h-10 rounded-full px-4 ${locked ? off : ''}`} disabled={busy} aria-pressed={locked} title={locked ? t('Let students in again', 'Cho sinh viên vào lại') : t('Keep anyone else out', 'Không cho ai vào thêm')} onClick={() => act({ type: 'lock', on: !locked })}>
          {locked ? <Lock /> : <LockOpen />}
          {locked ? t('Room locked', 'Phòng đã khóa') : t('Lock room', 'Khóa phòng')}
        </Button>
        {/* apart from everything else, so it is not clicked by accident */}
        <Button
          variant="destructive"
          className="ml-2 h-10 rounded-full px-4 font-bold sm:ml-6"
          disabled={busy}
          onClick={() => {
            setAsking({ title: t('End the class for everyone? This cannot be undone.', 'Kết thúc lớp với tất cả mọi người? Không thể hoàn tác.'), label: t('End class', 'Kết thúc lớp'), action: { type: 'end' } });
          }}
        >
          {t('End class', 'Kết thúc lớp')}
        </Button>
      </div>
      <ConfirmDialog open={!!asking} onOpenChange={(open) => !open && setAsking(null)} title={asking?.title ?? ''} confirmLabel={asking?.label ?? ''} onConfirm={() => asking && act(asking.action)} />
      {error && <p className="error" role="alert">{error}</p>}
      <SpeakingCard state={state} />
      <div className="room-grid">
        <div className="room-stage">{stage}</div>
        <div className="room-side">
          <CardControls state={state} busy={busy} deal={deal} ready={ready} questions={questions} />
          <section className="bg-card rounded-2xl border p-3 shadow-sm">
            <div className="bg-muted mb-3 flex gap-1 rounded-xl p-1">
              {tabButton('chat', (
                <>
                  {t('Chat', 'Tin nhắn')}
                  {tab !== 'chat' && messages > seen && <NewMessages />}
                </>
              ))}
              {tabButton('people', (
                <>
                  {t('People', 'Mọi người')} {students.length}
                  {hands > 0 && <span className="bg-cta text-cta-foreground rounded-full px-1.5 text-xs">✋ {hands}</span>}
                </>
              ))}
              {tabButton('notes', t('Notes', 'Ghi chú'))}
            </div>
            {/* all stay on the page, so the chat keeps arriving and typed notes stay */}
            <div className="room-pane" hidden={tab !== 'chat'}>{chat}</div>
            <div className="room-pane overflow-y-auto" hidden={tab !== 'notes'}>{notes}</div>
            <div className="room-pane overflow-y-auto" hidden={tab !== 'people'}>
              <h2 className="sr-only">{t('People', 'Mọi người')}</h2>
              <p className="text-muted-foreground mt-0 mb-1.5 text-xs font-bold uppercase">{t('Everyone', 'Tất cả')}</p>
              <div className="flex gap-2">
                {everyone(t('Mics', 'Micro'), micsOff, Mic, MicOff, { type: 'micAll', on: micsOff }, micsOff ? t('Allow all mics', 'Cho phép mọi micro') : t('Turn all mics off', 'Tắt mọi micro'))}
                {everyone('Camera', camerasOff, Video, VideoOff, { type: 'cameraAll', on: camerasOff }, camerasOff ? t('Allow all cameras', 'Cho phép mọi camera') : t('Turn all cameras off', 'Tắt mọi camera'))}
                {everyone(t('Sharing', 'Chia sẻ'), !screenShare, MonitorUp, MonitorOff, { type: 'screenShare', on: !screenShare }, screenShare ? t('Stop student screen sharing', 'Không cho sinh viên chia sẻ màn hình') : t('Allow student screen sharing', 'Cho sinh viên chia sẻ màn hình'))}
              </div>
              <p className="text-muted-foreground mt-4 mb-1.5 text-xs font-bold uppercase">{t('Students', 'Sinh viên')}</p>
              {students.length === 0 && <p className="text-muted-foreground text-sm">{t('Nobody has joined the class yet.', 'Chưa có ai tham gia lớp.')}</p>}
              <ul className="m-0 grid gap-1.5">
                {students.map((s) => (
                  <li key={s.id} className={`flex items-center gap-1.5 rounded-xl border p-1.5 ${s.handRaisedAt ? 'hand-up' : ''}`}>
                    <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold text-[#0b2a42] ${colourOf(s.name)}`}>
                      {initial(s.name)}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-semibold wrap-anywhere">{s.name}</span>
                    {s.handRaisedAt && one(t(`Lower ${s.name}’s hand`, `Hạ tay của ${s.name}`), Hand, { type: 'declineHand', userId: s.id }, 'bg-cta text-cta-foreground hover:bg-cta/85 hover:text-cta-foreground dark:bg-cta dark:hover:bg-cta/85')}
                    {s.micAllowed
                      ? one(t(`Turn ${s.name}’s mic off`, `Tắt micro của ${s.name}`), Mic, { type: 'micOff', userId: s.id })
                      : one(t(`Allow ${s.name}’s mic`, `Cho ${s.name} dùng micro`), MicOff, { type: 'allowMic', userId: s.id }, off)}
                    {s.camBlocked
                      ? one(t(`Allow ${s.name}’s camera`, `Cho ${s.name} dùng camera`), VideoOff, { type: 'allowCamera', userId: s.id }, off)
                      : one(t(`Turn ${s.name}’s camera off`, `Tắt camera của ${s.name}`), Video, { type: 'cameraOff', userId: s.id })}
                    {one(t(`Remove ${s.name}`, `Đưa ${s.name} ra`), UserX, { type: 'remove', userId: s.id }, 'text-destructive hover:text-destructive', t(`Remove ${s.name} from the class?`, `Đưa ${s.name} ra khỏi lớp?`))}
                  </li>
                ))}
              </ul>
              {state.removed.length > 0 && (
                <>
                  <p className="text-muted-foreground mt-4 mb-1.5 text-xs font-bold uppercase">{t('Removed', 'Đã đưa ra')}</p>
                  <ul className="m-0 grid gap-1.5">
                    {state.removed.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="min-w-0 wrap-anywhere">{s.name}</span>
                        <Button variant="outline" size="sm" disabled={busy} onClick={() => act({ type: 'restore', userId: s.id })}>{t('Let back in', 'Cho vào lại')}</Button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
