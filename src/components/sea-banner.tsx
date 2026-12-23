'use client';
import { useId } from 'react';

const ink = '#10243d';
const cream = '#f7f1e1';
const red = '#d9442f';

/** A koi, facing right with its middle at 0,0: flat colours and one ink line, as in a woodblock print. */
export const Koi = ({ at, fill, patch }: { at: string; fill: string; patch: string }) => (
  <g transform={at} stroke={ink} strokeWidth="1.3" strokeLinejoin="round">
    <path d="M-12 0q-6-9-12-8q3 8 0 16q6 1 12-8z" fill={fill} />
    <path d="M-13 0C-6-11 10-10 17 0C10 10-6 11-13 0z" fill={fill} />
    <path d="M-4-6q8-2 9 4q-6 5-9-4z" fill={patch} stroke="none" />
    <path d="M7-6q-4 6 0 12" fill="none" />
    <circle cx="11" cy="-2" r="1.5" fill={ink} stroke="none" />
  </g>
);

const Jelly = ({ at }: { at: string }) => (
  <g transform={at} strokeLinecap="round">
    <path d="M-8 4q-4 8 0 14t-1 10M0 5q4 8 0 14t1 12M8 4q4 7 0 13t2 9" fill="none" stroke="#f4b8ae" strokeWidth="2" />
    <path d="M-13 4C-13-16 13-16 13 4q-4-4-8.5 0q-4.500-4-9 0q-4.500-4-8.500 0z" fill="#f4b8ae" stroke={ink} strokeWidth="1.3" />
    <path d="M-7-4q3-6 9-6" fill="none" stroke={cream} strokeWidth="2" />
  </g>
);

/** Swimming left; the shell is marked with the hexagons of a kikko pattern. */
export const Turtle = ({ at }: { at: string }) => (
  <g transform={at} stroke={ink} strokeWidth="1.3" strokeLinejoin="round">
    <path d="M-10-9q-13-13-25-9q8 10 19 15zM-9 9q-11 14-22 13q6-11 15-17zM14-8q10-8 17-4q-5 8-12 10zM14 8q10 8 16 5q-5-8-12-10zM21 0l9 0z" fill="#8fbf8a" />
    <path d="M-20-3q-12-6-17 2q4 9 17 4z" fill="#8fbf8a" />
    <circle cx="-31" cy="-1" r="1.4" fill={ink} stroke="none" />
    <ellipse rx="22" ry="15" fill="#3f7d58" />
    <path d="M-7-6h14l6 6l-6 6h-14l-6-6zM-7-6l-5-7M7-6l5-7M13 0h9M7 6l5 7M-7 6l-5 7M-13 0h-9" fill="none" stroke="#c9dfa9" />
  </g>
);

/** A woodblock sea: seigaiha scales under a curling crest, with a red sun by day and a pale moon by night. */
export function SeaBanner() {
  const id = useId();
  return (
    <svg viewBox="0 0 360 136" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="absolute inset-0 size-full">
      <defs>
        {/* each scale is rings inside rings; the second row overlaps the first by half */}
        <pattern id={id} width="28" height="14" patternUnits="userSpaceOnUse">
          <rect width="28" height="14" fill="#1d4e79" />
          {[[0, 7], [28, 7], [14, 14], [0, 21], [28, 21]].map(([x, y]) =>
            [14, 10, 6, 2].map((r, i) => <circle key={`${x}-${y}-${r}`} cx={x} cy={y} r={r} fill={i % 2 ? '#7fb3c8' : '#1d4e79'} />),
          )}
        </pattern>
      </defs>
      <circle cx="232" cy="44" r="26" className="fill-[#d9442f] dark:fill-[#f3ead2]" />
      <path d="M0 74q45-18 90 0t90 0t90 0t90 0v62H0z" fill={`url(#${id})`} />
      <path d="M0 74q45-18 90 0t90 0t90 0t90 0" fill="none" stroke="#f7f1e1" strokeWidth="3" />
      {/* the great wave on the left, curling back on itself, with its claws of foam */}
      <path d="M0 40C22 16 70 8 96 30c14 12 12 30-2 32c-11 1-16-12-7-17c-14-6-27 4-24 19c3 17 24 24 47 20C74 98 34 82 0 100z" fill="#173d63" />
      <path d="M0 40C22 16 70 8 96 30c14 12 12 30-2 32M0 56c18-20 44-28 62-22M0 72c12-14 28-22 44-21" fill="none" stroke="#f7f1e1" strokeWidth="3" strokeLinecap="round" />
      {[[99, 31, 3.5], [108, 41, 2.5], [103, 56, 3], [88, 20, 2.5], [115, 27, 2], [76, 14, 2]].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#f7f1e1" />
      ))}
      {/* one koi leaps past the sun; the rest of the company swims below */}
      <Koi at="translate(184 46) rotate(-32)" fill={red} patch={cream} />
      <path d="M162 68q4-8 9-9M172 72q7-5 12-3" fill="none" stroke={cream} strokeWidth="2" strokeLinecap="round" />
      <Koi at="translate(146 104)" fill={cream} patch={red} />
      <Koi at="translate(192 122) scale(0.8)" fill="#f2a63b" patch={cream} />
      <Turtle at="translate(268 104) rotate(8)" />
      <Jelly at="translate(330 82)" />
      <Jelly at="translate(34 108) scale(0.7)" />
    </svg>
  );
}
