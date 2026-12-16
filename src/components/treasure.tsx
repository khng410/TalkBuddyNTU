/** The five treasures of the reef's chest, each drawn from the sea, in a 48 x 48 box. */
const ink = '#5a3d2a';

/** A rainbow pearl resting in its shell. */
const Pearl = () => (
  <>
    <path d="M4 30q4 16 20 16t20-16q-6 6-10 2q-4 6-10 2q-6 4-10-2q-4 4-10-2z" fill="#ffb3c7" stroke="#b0506c" strokeWidth="1.500" />
    <circle cx="24" cy="21" r="14" fill="#fff" stroke="#c9b8e8" />
    <path d="M12 24q3 11 13 10q8-1 11-9q-10 8-24-1z" fill="#ffc9e3" />
    <path d="M34 13q5 7 2 14q4-8-2-14z" fill="#a9e8ff" />
    <ellipse cx="18" cy="15" rx="5" ry="3.500" fill="#fff" stroke="#e6dcff" transform="rotate(-35 18 15)" />
  </>
);

/** A doubloon with Gió's wings over the waves. */
const Doubloon = () => (
  <>
    <circle cx="24" cy="24" r="21" fill="#f2a900" stroke={ink} strokeWidth="1.500" />
    <circle cx="24" cy="24" r="17" fill="#ffd34d" stroke="#fff3b0" strokeWidth="1.500" strokeDasharray="0.100 4.450" strokeLinecap="round" />
    <path d="M9 22q8-10 15 0q7-10 15 0q-8-3-13 5h-4q-5-8-13-5z" fill="#c67f00" />
    <path d="M12 32q4-4 8 0t8 0t8 0" fill="none" stroke="#c67f00" strokeWidth="2.500" strokeLinecap="round" />
    <path d="M10 17q4-9 13-10" fill="none" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" opacity="0.8" />
  </>
);

/** The heart of the sea, cut in facets. */
const Gem = () => (
  <g stroke="#e8fbff" strokeWidth="0.800" strokeLinejoin="round">
    <path d="M24 45L3 17L12 5h24l9 12z" fill="#2f6bff" />
    <path d="M3 17h13L12 5z" fill="#7fe3ff" />
    <path d="M12 5l4 12l8-12z" fill="#3fb8ff" />
    <path d="M24 5l-8 12h16z" fill="#b9f3ff" />
    <path d="M24 5l8 12l4-12z" fill="#5a8cff" />
    <path d="M36 5l-4 12h13z" fill="#9d7bff" />
    <path d="M3 17l21 28l-8-28z" fill="#38d2e8" />
    <path d="M32 17L24 45l21-28z" fill="#6a3ff0" />
    <path d="M14 8l5 1" stroke="#fff" strokeWidth="2" />
  </g>
);

/** A captain's key: an anchor at one end, a ruby at the other. */
const Key = () => (
  <g transform="rotate(35 24 24)" stroke={ink} strokeWidth="1.200" strokeLinejoin="round">
    <path d="M21.500 16h5v24h-5z" fill="#ffc83d" />
    <path d="M26 30h7v4h-4v2h4v4h-7z" fill="#ffc83d" />
    <circle cx="24" cy="10" r="9" fill="#ffd966" />
    <path d="M24 3.500l5 6.500l-5 6.500l-5-6.500z" fill="#ff3d6e" />
    <path d="M22 8l2-2.500" fill="none" stroke="#fff" strokeWidth="1.500" />
    <path d="M13 37q2 9 11 9t11-9l-5 2q-1 3-6 3t-6-3z" fill="#f2a900" />
  </g>
);

/** The crown of the reef: coral points tipped with pearls. */
const Crown = () => (
  <g stroke={ink} strokeWidth="1.200" strokeLinejoin="round">
    <path d="M6 38L4 14l11 11l9-19l9 19l11-11l-2 24z" fill="#ffc83d" />
    <path d="M24 30V16m0 7l-5-4m5 1l5-4M9 34l-3-13m3 5l5-1M39 34l3-13m-3 5l-5-1" fill="none" stroke="#ff6b5e" strokeWidth="2.500" strokeLinecap="round" />
    <path d="M6 36h36v8H6z" fill="#f2a900" />
    <path d="M24 36l4 4l-4 4l-4-4z" fill="#38d2e8" />
    <circle cx="13" cy="40" r="2.500" fill="#ff3d6e" />
    <circle cx="35" cy="40" r="2.500" fill="#9d7bff" />
    {[[4, 13], [24, 6], [44, 13]].map(([x, y]) => (
      <circle key={x} cx={x} cy={y} r="3.500" fill="#fff" />
    ))}
  </g>
);

// in the order the taps bring them, each with the colour of its light
export const treasures = [
  { art: Pearl, light: '#ffd6f0' },
  { art: Doubloon, light: '#ffe27a' },
  { art: Gem, light: '#7fe3ff' },
  { art: Key, light: '#ffb347' },
  { art: Crown, light: '#d7a6ff' },
];

export function Treasure({ kind, className }: { kind: number; className?: string }) {
  const Art = treasures[kind].art;
  return (
    <svg viewBox="0 0 48 48" className={`overflow-visible ${className ?? ''}`} style={{ filter: `drop-shadow(0 0 5px ${treasures[kind].light})` }} aria-hidden="true">
      <Art />
    </svg>
  );
}
