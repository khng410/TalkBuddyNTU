'use client';
import { useT } from '@/components/lang';
import { LoaderCircle, Music, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { Popover } from 'radix-ui';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { fileOf, genreFor, GENRES, isPrintPage, urlOf, type Genre } from '@/lib/songs';
import { cn } from '@/lib/utils';
import { follow, hush, isQuiet, loadLevels, onHush, setPlaying, useBeat } from './beat';
import { Gull } from './gull';
import { InkSea } from './ink-sea';
import { MusicNotes } from './music-notes';
import { Button } from './ui/button';

const GENRE = 'music-genre';
const VOLUME = 'music-volume';
const watch = (changed: () => void) => {
  window.addEventListener('music', changed);
  return () => window.removeEventListener('music', changed);
};
const save = (key: string, value: string) => {
  localStorage.setItem(key, value);
  window.dispatchEvent(new Event('music'));
};
const savedVolume = () => {
  const v = Number(localStorage.getItem(VOLUME) ?? 0.4);
  return v >= 0 && v <= 1 ? v : 0.4;
};
/** An iPhone keeps the volume to its own buttons: it takes what is set and puts the old value back a moment later. */
function useCanSetVolume() {
  const [can, setCan] = useState(false);
  useEffect(() => {
    const probe = new Audio();
    probe.volume = 0.5;
    const look = setTimeout(() => setCan(probe.volume === 0.5), 50);
    return () => clearTimeout(look);
  }, []);
  return can;
}

/** `held`: asked to play while a microphone is open or a recording plays. */
type State = 'off' | 'loading' | 'on' | 'broken' | 'held';
const settled = (s: State): State => (s === 'broken' || s === 'held' ? s : 'off');

/** The music button in the header and its panel. The sound stays outside the panel, so it goes on when the panel closes and from page to page. */
export function MusicButton() {
  const t = useT();
  const path = usePathname();
  const chosen = useSyncExternalStore(watch, () => localStorage.getItem(GENRE), () => null);
  const genre = genreFor(path, chosen);
  const sound = useRef<HTMLAudioElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [loaded, setLoaded] = useState('');
  const [state, setState] = useState<State>('off');
  const active = state === 'on' || state === 'loading';
  const song = genre && GENRES[genre].includes(loaded) ? loaded : '';
  useBeat(button);

  const start = (next: string) => {
    const audio = sound.current!;
    if (isQuiet()) return setState('held');
    loadLevels();
    if (audio.dataset.song !== next || audio.error) {
      audio.dataset.song = next;
      audio.dataset.file = fileOf(next);
      audio.src = urlOf(next);
    }
    audio.volume = savedVolume();
    // refused or overtaken by another song: the events below tell which
    audio.play().catch(() => audio.paused && setState(settled));
  };
  const any = (of: Genre) => GENRES[of][Math.floor(Math.random() * GENRES[of].length)];
  const step = (by: number) => {
    if (!genre) return;
    const list = GENRES[genre];
    start(song ? list[(list.indexOf(song) + by + list.length) % list.length] : any(genre));
  };

  useEffect(() => {
    const audio = sound.current!;
    follow(audio);
    const leave = onHush(() => audio.pause());
    return () => {
      leave();
      follow(null);
      setPlaying(false);
    };
  }, []);
  useEffect(() => setPlaying(active), [active]);
  // another page or another choice: music that plays moves on to it, and stops at the class room's door
  useEffect(() => {
    const audio = sound.current!;
    if (!genre) return hush();
    if (!audio.paused && !audio.error && !GENRES[genre].includes(audio.dataset.song ?? '')) start(any(genre));
  }, [genre]);

  return (
    <>
      <audio
        ref={sound}
        preload="none"
        onPlay={(e) => {
          // a media key or the lock screen can start it without the button
          if (!genre || isQuiet()) return e.currentTarget.pause();
          setLoaded(e.currentTarget.dataset.song ?? '');
          setState('loading');
        }}
        onWaiting={() => setState('loading')}
        onPlaying={() => setState('on')}
        onPause={() => setState(settled)}
        onEnded={() => step(1)}
        onError={() => setState('broken')}
      />
      {genre && (
        <Popover.Root onOpenChange={() => setState((s) => (s === 'held' ? 'off' : s))}>
          <Popover.Trigger asChild>
            <Button ref={button} type="button" variant="ghost" size="icon-lg" className={cn('relative overflow-hidden rounded-full', active && 'bg-secondary text-primary')} aria-label={active && song ? t(`Music, playing ${song}`, `Nhạc, đang phát ${song}`) : state === 'broken' ? t('Music, not available right now', 'Nhạc, hiện chưa dùng được') : t('Music', 'Nhạc')}>
              <span data-fill="" aria-hidden="true" className="music-fill bg-primary/30 absolute inset-0" />
              <Music className="relative" />
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              aria-label={t('Music', 'Nhạc')}
              align="end"
              sideOffset={8}
              collisionPadding={12}
              className={cn(
                'bg-card text-card-foreground animate-in fade-in slide-in-from-top-2 z-50 max-h-[var(--radix-popover-content-available-height)] w-[min(22rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl shadow-2xl outline-none dark:border',
                isPrintPage(path) && 'ink ink-theme',
              )}
            >
              <Scene genre={genre} song={song} state={state} print={isPrintPage(path)} onPlay={() => (active ? sound.current!.pause() : start(song || any(genre)))} onStep={step} />
              <Choices genre={genre} matched={genre !== chosen} song={song} active={active} onSong={start} onVolume={(v) => (sound.current!.volume = v)} />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </>
  );
}

/** The sea that moves with the song, with Gió on it and the buttons in the water. */
function Scene({ genre, song, state, print, onPlay, onStep }: { genre: Genre; song: string; state: State; print: boolean; onPlay: () => void; onStep: (by: number) => void }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  useBeat(box);
  const active = state === 'on' || state === 'loading';
  const round = 'bg-card text-card-foreground hover:bg-muted dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90 pointer-events-auto relative grid shrink-0 cursor-pointer place-items-center rounded-full shadow-md transition-[background-color,scale] active:scale-95';
  return (
    <div ref={box} className={cn('relative isolate h-60 overflow-hidden', print ? 'music-print' : 'sea-scene music-sea bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)]')}>
      {/* a little wider than the box, so the foam drawn along the canvas edge stays out of sight */}
      <div className="absolute -inset-x-1 top-0 -bottom-1"><InkSea /></div>
      <div aria-hidden="true" className="pointer-events-none absolute top-14 right-[12%]">
        <span data-lift="26" className="music-lift block">
          <Gull pose="wait" headphones className="block size-16" />
          <MusicNotes className="-top-1 left-0" />
        </span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 p-5 pr-[38%] text-[var(--music-text)]">
        <p className="m-0 text-lg leading-tight font-bold wrap-anywhere">{song || genre}</p>
        <p className="m-0 mt-1 text-sm">{song ? 'Kevin MacLeod' : t('Press play', 'Bấm phát')}</p>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-center gap-5">
        <button type="button" data-slot="button" aria-label={t('Previous song', 'Bài trước')} className={cn(round, 'size-11')} onClick={() => onStep(-1)}><SkipBack aria-hidden="true" className="size-5" /></button>
        <button type="button" data-slot="button" aria-label={active ? t('Pause', 'Tạm dừng') : t('Play', 'Phát')} className={cn(round, 'size-16')} onClick={onPlay}>
          {state === 'loading' ? <LoaderCircle aria-hidden="true" className="size-7 animate-spin" /> : active ? <Pause aria-hidden="true" className="size-7 fill-current" /> : <Play aria-hidden="true" className="size-7 translate-x-0.5 fill-current" />}
        </button>
        <button type="button" data-slot="button" aria-label={t('Next song', 'Bài tiếp theo')} className={cn(round, 'size-11')} onClick={() => onStep(1)}><SkipForward aria-hidden="true" className="size-5" /></button>
      </div>
      {/* always here, or a screen reader may not read what is put in it */}
      <p role="status" className={state === 'broken' || state === 'held' ? 'bg-card text-destructive absolute inset-x-4 bottom-22 m-0 rounded-lg px-3 py-2 text-center text-sm font-semibold shadow-md' : 'sr-only'}>
        {state === 'broken' ? t('Music is not available right now. Try again later.', 'Hiện chưa phát được nhạc. Bạn thử lại sau nhé.') : state === 'held' ? t('Music waits while you record or listen to yourself.', 'Nhạc tạm dừng khi bạn ghi âm hoặc nghe lại giọng mình.') : active && song ? t(`Playing ${song}`, `Đang phát ${song}`) : ''}
      </p>
    </div>
  );
}

function Choices({ genre, matched, song, active, onSong, onVolume }: { genre: Genre; matched: boolean; song: string; active: boolean; onSong: (song: string) => void; onVolume: (v: number) => void }) {
  const t = useT();
  const [volume, setVolume] = useState(savedVolume);
  const canSetVolume = useCanSetVolume();
  return (
    <div className="grid gap-3 p-4">
      {canSetVolume && (
        <label className="grid min-h-11 grid-cols-[4.5rem_1fr] items-center gap-3 font-semibold">
          {t('Volume', 'Âm lượng')}
          <input type="range" min="0" max="1" step="0.05" value={volume} aria-valuetext={`${Math.round(volume * 100)}%`} className="accent-primary h-11 w-full min-w-0 cursor-pointer"
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              onVolume(v);
              localStorage.setItem(VOLUME, String(v));
            }} />
        </label>
      )}
      <label className="grid grid-cols-[4.5rem_1fr] items-center gap-3 font-semibold">
        {t('Genre', 'Thể loại')}
        <select className="border-border min-h-11 w-full min-w-0 font-normal" value={matched ? '' : genre} onChange={(e) => save(GENRE, e.target.value)}>
          <option value="">{t('Match the page', 'Theo trang đang mở')}</option>
          {Object.keys(GENRES).map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <ul className="m-0 grid list-none gap-0.5 p-0" aria-label={t(`${genre} songs`, `Các bài ${genre}`)}>
        {GENRES[genre].map((s) => (
          <li key={s}>
            <button type="button" data-slot="button" aria-current={s === song || undefined} onClick={() => onSong(s)}
              className={cn('hover:bg-muted flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left', s === song && 'bg-secondary text-primary font-semibold')}>
              <span className="w-4 shrink-0">{s === song && (active ? <Music aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />)}</span>
              {s}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground m-0 text-sm">
        {t('Music by Kevin MacLeod', 'Nhạc của Kevin MacLeod')} (<a href="https://incompetech.com" target="_blank" rel="noreferrer" className="underline">incompetech.com</a>), {t('licensed under', 'theo giấy phép')}{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">Creative Commons: By Attribution 4.0</a>. {t('Files made smaller and evened in volume.', 'Tệp đã được nén nhỏ và cân bằng âm lượng.')}
      </p>
    </div>
  );
}
