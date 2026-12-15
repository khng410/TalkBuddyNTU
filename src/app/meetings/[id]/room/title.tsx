import { NightCamp } from '@/components/night-camp';
import { Wave } from '@/components/ocean-scene';
import { TapGull } from '@/components/tap-gull';

/** Gió's island: sand, a palm, a beach umbrella, a crab and a starfish. */
function Island() {
  return (
    <svg viewBox="0 0 200 64" preserveAspectRatio="xMidYMax meet" className="absolute right-0 bottom-0 h-16 w-full max-w-52" aria-hidden="true">
      <path d="M4 64Q24 44 70 44t66-4q44-2 60 24z" fill="#f3d9a4" />
      <path d="M22 60q40-12 80-9t76 5" fill="none" stroke="#e6c27e" strokeWidth="2" strokeLinecap="round" />
      {/* palm */}
      <path d="M150 46q8-18 0-32" fill="none" stroke="#a9744f" strokeWidth="6" strokeLinecap="round" />
      <path d="M150 14q-20-8-34 8q18-7 34-4zM150 14q-8-18-30-12q18 2 28 16zM150 14q10-18 32-10q-20 0-30 14zM150 14q22-6 32 12q-16-9-32-7z" fill="#3fae6a" stroke="#2e8b57" strokeWidth="1" strokeLinejoin="round" />
      <circle cx="147" cy="18" r="3.500" fill="#8a5a3b" />
      <circle cx="154" cy="19" r="3.500" fill="#8a5a3b" />
      {/* umbrella */}
      <path d="M58 52l-6-28" stroke="#8a5a3b" strokeWidth="2.500" strokeLinecap="round" />
      <path d="M30 30q4-20 24-18t20 16q-22-4-44 2z" fill="#ff7a59" />
      <path d="M45 27q2-12 9-15q9 4 9 15q-9-1-18 0z" fill="#fff" />
      {/* starfish */}
      <path d="M92 48l2.500 5l6 .500l-4.500 4l1.500 5.500l-5.500-3l-5.500 3l1.500-5.500l-4.500-4l6-.500z" fill="#ffb627" stroke="#e8930c" strokeWidth="1" strokeLinejoin="round" />
      {/* crab */}
      <g fill="#ff5d5d" stroke="#c93c3c" strokeWidth="1">
        <ellipse cx="118" cy="55" rx="7" ry="4.500" />
        <circle cx="109" cy="51" r="2.500" />
        <circle cx="127" cy="51" r="2.500" />
        <path d="M112 58l-4 3M116 59l-2 4M120 59l2 4M124 58l4 3" fill="none" />
        <circle cx="116" cy="52" r="1" fill="#24455c" stroke="none" />
        <circle cx="120" cy="52" r="1" fill="#24455c" stroke="none" />
      </g>
    </svg>
  );
}

/** The class's name, with Gió's place beside it: flying over her beach by day, asleep under her lighthouse by night. */
export function RoomTitle({ title }: { title: string }) {
  return (
    <div className="room-title">
      <h1 title={title}>{title}</h1>
      <div className="room-sky">
        <div className="absolute inset-0 dark:hidden">
          <div className="absolute inset-x-0 bottom-0 h-6 overflow-hidden" aria-hidden="true">
            <Wave className="sea-wave bottom-0 h-5! opacity-60 [animation-duration:11s]" fill="var(--sea-water)" />
            <Wave className="sea-wave -bottom-1 h-3.5! opacity-80 [animation-direction:reverse] [animation-duration:7s]" fill="var(--sea-water)" />
          </div>
          <Island />
          <TapGull className="size-12" />
        </div>
        <div className="absolute inset-0 hidden dark:block">
          <NightCamp />
        </div>
      </div>
    </div>
  );
}
