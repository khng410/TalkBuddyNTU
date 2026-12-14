import { drawnLook, type Drawn } from '@/lib/sea';
import { Cheek, Eye, Line, SeaAnimal } from './animals';
import { PearlIcon } from './icons';

/** The three shop things that are not animals, drawn the same way. */
function Wave() {
  const water = '#3bbfcb';
  const body = 'M3 55C3 31 17 10 36 10c15 0 25 10 24 21c-1 9-12 12-17 6c-3-4-1-10 5-9c-3-6-15-4-15 8c0 11 11 18 28 17q1 6-5 6q-13 5-26 0t-27-4z';
  return (
    <>
      <path d={body} fill={water} />
      <path d="M11 44c1-15 10-27 24-29" fill="none" stroke="#fff" strokeWidth="3" />
      <g fill="#fff" strokeWidth="1.800">
        <circle cx="59" cy="26" r="3.500" />
        <circle cx="55" cy="14" r="2.500" />
        <circle cx="47" cy="6" r="1.800" />
      </g>
      <Eye x={18} y={39} />
      <Eye x={32} y={39} />
      <Cheek x={13} y={46} />
      <Cheek x={36} y={46} />
      <Line d="M21 46q4 4 8 0" />
    </>
  );
}

function Star() {
  return (
    <>
      <path d="M32 5q3 0 5 6l4 10l12 1q10 1 3 8l-9 8l3 13q2 10-7 5l-11-7l-11 7q-9 5-7-5l3-13l-9-8q-7-7 3-8l12-1l4-10q2-6 5-6z" fill="#ffd166" />
      <Eye x={26} y={30} />
      <Eye x={38} y={30} />
      <Cheek x={21} y={37} />
      <Cheek x={43} y={37} />
      <Line d="M28 36q4 5 8 0" />
      <path d="M8 8v8m-4-4h8M56 48v8m-4-4h8" fill="none" stroke="#ffb627" />
    </>
  );
}

function Ticket() {
  return (
    <g transform="rotate(-8 32 32)">
      <path d="M7 16h50a3 3 0 013 3v7a6 6 0 000 12v7a3 3 0 01-3 3H7a3 3 0 01-3-3v-7a6 6 0 000-12v-7a3 3 0 013-3z" fill="#ff7a59" />
      <path d="M43 19v3m0 5v3m0 5v3m0 5v2" fill="none" stroke="#fff" />
      <path d="M49.500 25l2 4.500l5 .500l-3.500 3.500l1 5l-4.500-2.500l-4.500 2.500l1-5l-3.500-3.500l5-.500z" fill="#ffd166" strokeWidth="1.500" />
      <Eye x={18} y={29} />
      <Eye x={32} y={29} />
      <Cheek x={14} y={36} />
      <Cheek x={36} y={36} />
      <Line d="M21 36q4 4 8 0" />
    </g>
  );
}

const things = { wave: Wave, star: Star, ticket: Ticket };
const isThing = (kind: Drawn): kind is keyof typeof things => kind in things;

/** What a shop item looks like: our drawing when we have one, else the emoji the admin typed. */
export function ShopArt({ look, className = 'size-16' }: { look: string; className?: string }) {
  const kind = drawnLook(look);
  if (!kind) return look ? <span aria-hidden="true" className="max-w-full text-center text-5xl leading-none wrap-anywhere sm:text-6xl">{look}</span> : <PearlIcon className={className} />;
  if (!isThing(kind)) return <SeaAnimal kind={kind} className={className} />;
  const Drawing = things[kind];
  return (
    <svg viewBox="0 0 64 64" className={`overflow-visible ${className}`} aria-hidden="true" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round">
      <Drawing />
    </svg>
  );
}
