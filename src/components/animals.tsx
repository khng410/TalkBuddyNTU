import type { Animal } from '@/lib/sea';

/**
 * Our six sea animals, one per language (see animalFor). Outlines follow the text colour, like icons.tsx;
 * faces use a fixed ink, so they look the same in light and dark.
 */
const ink = '#0b2a42';
const coral = '#ff7a59';
const aqua = '#7fd1d8';
const sun = '#ffd166';

export const Eye = ({ x, y, r = 3.5 }: { x: number; y: number; r?: number }) => (
  <g stroke="none">
    <circle cx={x} cy={y} r={r} fill={ink} />
    <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.4} fill="#fff" />
  </g>
);

export const Cheek = ({ x, y }: { x: number; y: number }) => <ellipse cx={x} cy={y} rx="3.200" ry="2.100" fill="#ff5d73" opacity="0.550" stroke="none" />;

/** A smile or other line drawn on the animal itself. */
export const Line = ({ d }: { d: string }) => <path d={d} fill="none" stroke={ink} strokeWidth="2" />;

/** Leaping out of the water. */
function Dolphin() {
  const blue = '#4fb3d9';
  const body = 'M12 49C9 30 20 13 37 13c10 0 17 6 18 15l5 3q4 4-2 6l-10 1c-6-2-12-6-19-4c-7 3-10 10-10 17z';
  return (
    <>
      <path d="M26 17C21 13 20 8 21 3c9 1 15 5 18 11z" fill={blue} />
      <path d="M19 44c-6 2-13 6-16 14q7-3 12 1q4-5 12-4q-2-7-8-11z" fill={blue} />
      <path d={body} fill={blue} />
      <path d="M19 51c0-7 3-14 10-17c7-2 13 2 19 4l10-1q3-1 3-3c-8 1-13 0-20-4c-12-6-22 5-22 21z" fill="#e3f6fa" stroke="none" />
      <path d={body} fill="none" />
      <path d="M36 32c1 7-3 12-10 13q0-7 3-11" fill={blue} />
      <Line d="M46 33q7 2 12 0" />
      <Eye x={45} y={23} />
      <Cheek x={41} y={29} />
      <path d="M50 46q5 6 0 8q-5-2 0-8zM59 52q3 4 0 5q-3-1 0-5z" fill={aqua} strokeWidth="1.500" />
    </>
  );
}

/** A round little koi, blowing bubbles. */
function Fish() {
  const orange = '#ff9f43';
  return (
    <>
      <path d="M17 33C12 28 9 19 2 18q4 9 3 15q1 7-3 14c7-1 10-9 15-14z" fill={coral} />
      <path d="M22 20C24 9 35 6 45 9q-4 3-3 8zM27 49q1 9 12 10q-3-4-1-8z" fill={coral} />
      <path d="M13 33c5-14 16-20 28-19c13 1 21 10 21 20s-10 18-23 18c-11 0-20-7-26-19z" fill={orange} />
      <path d="M28 17c-6 9-6 23 1 32l9 3c-7-10-8-27-1-38z" fill="#fff" stroke="none" />
      <path d="M13 33c5-14 16-20 28-19c13 1 21 10 21 20s-10 18-23 18c-11 0-20-7-26-19z" fill="none" />
      <path d="M36 37q-4 8-13 6q2-9 13-6z" fill={coral} />
      <Eye x={50} y={28} r={4.2} />
      <Cheek x={47} y={37} />
      <Line d="M61 38q-4 4-8 1" />
      <g stroke={aqua} strokeWidth="2" fill="none">
        <circle cx="55" cy="9" r="3.500" />
        <circle cx="61" cy="2" r="1.800" />
      </g>
    </>
  );
}

function Turtle() {
  const skin = '#a8e08a';
  return (
    <>
      <path d="M8 44l-7 4l9 2z" fill={skin} />
      <path d="M13 46q-3 10-11 10q0-9 6-12zM32 46q2 11 13 12q1-9-7-14z" fill={skin} />
      <path d="M36 44c0-6 2-10 4-13c-1-10 4-17 12-17s11 6 11 13s-5 12-12 12q-2 6-7 9z" fill={skin} />
      <path d="M5 43c0-17 9-29 21-29s21 12 21 29z" fill="#2f9e6e" />
      <path d="M20 21h12l6 10l-6 10H20l-6-10z" fill="#62c48c" />
      <path d="M20 21l-5-4M32 21l5-4M14 31H6M38 31h8" fill="none" />
      <rect x="4" y="41" width="44" height="8" rx="4" fill={sun} />
      <Eye x={54} y={24} />
      <Cheek x={51} y={31} />
      <Line d="M55 32q3 3 7 0" />
    </>
  );
}

function Crab() {
  const red = '#ff6f4d';
  /** One side: the other is the same, mirrored. */
  const side = (
    <>
      <path d="M16 45L7 48l-3 7M19 51l-7 5l-1 6M25 53l-3 9" fill="none" stroke={red} strokeWidth="3.500" />
      <path d="M17 39q-8-1-9-11" fill="none" stroke={red} strokeWidth="4.500" />
      <path d="M9 29C1 27-1 15 7 8l2 10l6-9c6 7 4 19-6 20z" fill={red} />
    </>
  );
  return (
    <>
      {side}
      <g transform="matrix(-1 0 0 1 64 0)">{side}</g>
      <path d="M25 32v-9M39 32v-9" fill="none" />
      <ellipse cx="32" cy="43" rx="19" ry="13" fill={red} />
      <circle cx="25" cy="21" r="6" fill="#fff" />
      <circle cx="39" cy="21" r="6" fill="#fff" />
      <Eye x={26} y={22} />
      <Eye x={38} y={22} />
      <Cheek x={20} y={43} />
      <Cheek x={44} y={43} />
      <path d="M25 41q7 2 14 0q-2 9-7 9t-7-9z" fill={ink} stroke={ink} strokeWidth="1.500" />
      <path d="M28 48q4-4 8 0q-4 3-8 0z" fill="#ffb3a1" stroke="none" />
    </>
  );
}

function Octopus() {
  return (
    <>
      <path
        d="M14 32C12 14 20 4 32 4s20 10 18 28c0 8 2 13 7 13q5-1 2-4c7-1 7 10-1 13c-7 2-13-2-15-9c0 7 2 11 8 11c-3 7-15 8-16-8q-3 2-6 0c-1 16-13 15-16 8c6 0 8-4 8-11c-2 7-8 11-15 9c-8-3-8-14-1-13q-3 3 2 4c5 0 7-5 7-13z"
        fill="#b98be0"
      />
      <g fill="#e6d3f7" stroke="none">
        <circle cx="22" cy="12" r="3" />
        <circle cx="28" cy="9" r="1.500" />
        <circle cx="8" cy="50" r="1.800" />
        <circle cx="56" cy="50" r="1.800" />
        <circle cx="20" cy="55" r="1.800" />
        <circle cx="44" cy="55" r="1.800" />
      </g>
      <Eye x={24} y={26} r={4.2} />
      <Eye x={40} y={26} r={4.2} />
      <Cheek x={19} y={34} />
      <Cheek x={45} y={34} />
      <Line d="M28 33q4 5 8 0" />
    </>
  );
}

/** Big, calm and happy: every other language. */
function Whale() {
  const blue = '#5b8fd9';
  const body = 'M19 36C22 25 30 19 40 19c13 0 22 9 22 21s-10 18-24 18c-12 0-21-6-25-16q-4-6-4-13C4 29 0 24 2 17q6 0 9 5q3-6 12-5c0 7-4 11-9 12q0 4 5 7z';
  return (
    <>
      <path d={body} fill={blue} />
      <path d="M22 52c6-9 22-11 39-8c-3 9-12 14-23 14q-9 0-16-6z" fill="#dff3f6" stroke="none" />
      <path d="M31 52q10-4 22-3M35 55q7-2 13-2" fill="none" stroke={blue} strokeWidth="1.500" />
      <path d={body} fill="none" />
      <path d="M32 47q-1 8-9 9q0-7 4-11" fill={blue} />
      <Eye x={49} y={33} />
      <Cheek x={44} y={40} />
      <Line d="M61 42q-6 4-12 0" />
      <path d="M40 15v-5m0 0q-1-7-9-5m9 5q1-7 9-5" fill="none" stroke={aqua} strokeWidth="3" />
    </>
  );
}

const kinds: Record<Animal, () => React.ReactNode> = { dolphin: Dolphin, fish: Fish, turtle: Turtle, crab: Crab, octopus: Octopus, whale: Whale };

export function SeaAnimal({ kind, className = 'size-12' }: { kind: Animal; className?: string }) {
  const Drawing = kinds[kind];
  return (
    <svg viewBox="0 0 64 64" className={`overflow-visible ${className}`} aria-hidden="true" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round">
      <Drawing />
    </svg>
  );
}
