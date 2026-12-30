'use client';
import { useT } from '@/components/lang';
import Link from 'next/link';
import { useState } from 'react';
import { Meteors } from './night';
import { Cloud, Wave } from './ocean-scene';

const tower = 'M42 126L50 46h20l8 80z';

/** A spiral-striped tower on its rocks, with a keeper's cottage; at night its lamp glows and two beams turn. */
function Lighthouse() {
  return (
    <svg viewBox="0 0 120 150" className="absolute right-[3%] bottom-1 h-52 overflow-visible" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <g className="sea-night">
        <g className="light-turn">
          <path d="M60 31L-150 0v62zM60 31L270 0v62z" fill="#ffe9a3" opacity="0.16" />
          <path d="M60 31L-150 18v26zM60 31L270 18v26z" fill="#fff6c9" opacity="0.22" />
        </g>
        <circle className="camp-glow" cx="60" cy="31" r="24" fill="#ffd166" opacity="0.3" />
      </g>
      {/* tower: white, with red stripes winding up it */}
      <clipPath id="lighthouse-tower">
        <path d={tower} />
      </clipPath>
      <path d={tower} fill="#f4fafb" />
      <g clipPath="url(#lighthouse-tower)">
        {[58, 84, 110, 136].map((y) => (
          <path key={y} d={`M30 ${y}L90 ${y - 22}v12L30 ${y + 12}z`} fill="#e5484d" />
        ))}
        <path d="M62 46h20v80H68z" fill="#0b2a42" opacity="0.14" />
      </g>
      {[64, 90].map((y) => (
        <g key={y}>
          <path d={`M56 ${y + 9}v-6q4-6 8 0v6z`} fill="#24455c" />
          <path className="sea-night" d={`M58 ${y + 8}v-5q2-3 4 0v5z`} fill="#ffd166" />
        </g>
      ))}
      <path d="M54 126v-10q6-9 12 0v10z" fill="#8a5a3b" stroke="#24455c" strokeWidth="1.500" />
      {/* balcony, lamp room, dome and weather vane */}
      <path d="M44 44h32v5H44z" fill="#24455c" />
      <path d="M46 44v-7m7 7v-7m14 7v-7m7 7v-7M45 37h30" fill="none" stroke="#9fbccb" strokeWidth="1.200" />
      <rect x="51" y="23" width="18" height="21" fill="#ffd166" />
      <path d="M57 23v21m6-21v21" stroke="#24455c" strokeWidth="1" />
      <circle className="camp-glow" cx="60" cy="31" r="4" fill="#fff" />
      <path d="M48 24q2-14 12-15q10 1 12 15z" fill="#e5484d" />
      <path d="M60 9V0m0 1l11 3l-11 3" fill="#ffb627" stroke="#ffb627" strokeWidth="1.500" />
      {/* rocks, the keeper's cottage and the waves breaking */}
      <path d="M2 150q4-22 24-22q8-10 30-6q18-6 34 4q22-2 28 24z" fill="#4d6472" />
      <path d="M20 150q10-18 28-14t26-4q18 2 22 18z" fill="#5d7482" />
      <path d="M82 128v-15h24v15z" fill="#f3d9a4" />
      <path d="M79 114l15-13l15 13z" fill="#c9503c" />
      <rect x="87" y="117" width="6" height="6" fill="#ffd166" />
      <rect x="97" y="117" width="5" height="11" fill="#8a5a3b" />
      <g className="light-foam" fill="none" stroke="#e8f4f7" strokeWidth="2.500">
        <path d="M0 146q8-8 16 0t16 0M88 144q8-8 16 0t16 0" />
      </g>
    </svg>
  );
}

/** Rain from dark clouds, and now and then a bolt and a flash. Silent; without motion only the clouds stay. */
function Storm() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="storm-flash absolute inset-0 bg-[#dcecff]" />
      <svg viewBox="0 0 30 90" className="storm-bolt absolute top-8 left-[24%] h-28">
        <path d="M18 0L4 48h9L8 90l19-54h-10L26 0z" fill="#fff6c9" />
      </svg>
      {['-left-4 -top-5', 'left-[16%] -top-2', 'left-[38%] -top-5', 'left-[62%] -top-2'].map((place) => (
        <Cloud key={place} className={`w-36 fill-[#5d6f80]! ${place}`} />
      ))}
      {Array.from({ length: 60 }, (_, i) => (
        // scattered by steps that share no factor, so the eye finds no rows
        <span key={i} className="storm-drop" style={{ left: `${(i * 37) % 104}%`, animationDelay: `${-((i * 13) % 20) / 20}s`, animationDuration: `${0.7 + (i % 4) * 0.1}s` }} />
      ))}
    </div>
  );
}

/** The red bottle drifting past the lighthouse; in a storm unless `calm`. */
export function BottleScene({ calm, label, open, onTap, children }: { calm?: boolean; label: string; open?: boolean; onTap: () => void; children?: React.ReactNode }) {
  return (
    <div className="sea-scene relative h-64 overflow-hidden bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)]">
      <Meteors className="top-0 h-2/3" />
      <Wave className="sea-wave bottom-0 h-20! opacity-60 [animation-duration:13s]" fill="var(--sea-back, var(--sea-top))" />

      <Lighthouse />
      {!calm && <Storm />}

      <button
        type="button"
        data-slot="button"
        aria-label={label}
        aria-expanded={open}
        onClick={onTap}
        className="bottle-drift focus-visible:ring-ring/50 absolute bottom-4 left-[30%] w-15 cursor-pointer touch-manipulation rounded-xl border-0 bg-transparent p-0 outline-none focus-visible:ring-3 sm:w-19"
      >
        <span className="sea-float block">
          <span className="sea-rock block">
            <svg viewBox="0 0 80 44" className="block w-full -rotate-12 overflow-visible drop-shadow-[0_0_6px_#ff4d4d]" aria-hidden="true">
              <path d="M8 10h38q8 0 12 7h10v10H58q-4 7-12 7H8q-6 0-6-12t6-12z" fill="#e5383b" fillOpacity="0.8" stroke="#ff6b6b" strokeWidth="2" />
              <rect x="68" y="17" width="9" height="10" rx="2" fill="#a9744f" />
              <rect x="12" y="15" width="30" height="14" rx="2" fill="#fff3d6" />
              <path d="M18 19h18M18 24h12" stroke="#8a5a3b" strokeWidth="1.500" />
              <rect x="25" y="14" width="4" height="16" fill="#ffb627" />
            </svg>
          </span>
        </span>
      </button>

      <Wave className="sea-wave -bottom-2 h-10! opacity-90 [animation-direction:reverse] [animation-duration:9s] pointer-events-none" fill="var(--sea-top)" />

      {children}
    </div>
  );
}

/** No classes yet: a red bottle drifts past the lighthouse, and the note in it holds the way on. */
export function BottleSea() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-card my-4 overflow-hidden rounded-2xl border text-center">
      <BottleScene label={t('Open the message in the bottle', 'Mở lời nhắn trong chai')} open={open} onTap={() => setOpen(!open)}>
        {/* the note; the box is always here so screen readers hear it fill */}
        <div aria-live="polite" className="pointer-events-none absolute inset-x-3 top-3 grid justify-items-center">
          {open && (
            <div className="gio-say bg-card text-card-foreground pointer-events-auto max-w-sm rounded-2xl border px-4 py-3 shadow-lg">
              <p className="m-0 font-extrabold">{t('Your first story starts here ✨', 'Câu chuyện đầu tiên của bạn bắt đầu từ đây ✨')}</p>
              <p className="mt-1 mb-2 text-sm">{t('Join a small class and practise speaking with a tutor.', 'Tham gia một lớp nhỏ và luyện nói cùng trợ giảng.')}</p>
              <Link href="/meetings">{t('Find a class', 'Tìm lớp')}</Link>
            </div>
          )}
        </div>
      </BottleScene>
      <div className="grid gap-1 px-4 py-4">
        <p className="m-0 font-semibold">{t('No classes here yet.', 'Chưa có lớp nào ở đây.')}</p>
        <p className="text-muted-foreground m-0 text-sm">{t('Classes you took part in appear here after they end. Open the bottle to find one.', 'Các lớp bạn đã học sẽ hiện ở đây sau khi kết thúc. Mở chiếc chai để tìm một lớp.')}</p>
      </div>
    </div>
  );
}
