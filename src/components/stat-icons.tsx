/** Our own drawings for a finished class's numbers. Outlines and colours are Gió's, so they read the same day and night. */
import { Cheek, Eye, Line } from './animals';

const ink = '#24455c';
const coral = '#ff7a59';

const drawings = {
  // a life ring that tells the time
  time: (
    <>
      <circle cx="32" cy="32" r="26" fill={coral} />
      <path d="M13.6 13.6l8.5 8.5M50.4 13.6l-8.5 8.5M13.6 50.4l8.5-8.5M50.4 50.4l-8.5-8.5" stroke="#fff" strokeWidth="9" />
      <circle cx="32" cy="32" r="26" fill="none" />
      <circle cx="32" cy="32" r="15" fill="#fff" />
      <path d="M32 23v9l7 5" fill="none" strokeWidth="3.500" />
    </>
  ),
  // two buddies talking
  students: (
    <>
      <path d="M26 8h24q8 0 8 8v14q0 8-8 8l2 9l-11-9H26q-8 0-8-8V16q0-8 8-8z" fill="#ffd166" />
      <path d="M12 24h22q8 0 8 8v12q0 8-8 8H22l-11 9l2-9q-7-1-7-8V32q0-8 6-8z" fill="#7fd1d8" />
      <Eye x={18} y={36} r={3} />
      <Eye x={31} y={36} r={3} />
      <Line d="M20 43q4.500 4 9 0" />
    </>
  ),
  // a happy starfish
  stars: (
    <>
      <path d="M32 7l7.500 17l18 2l-13.500 12.500l4 18.500L32 47l-16 10l4-18.500L6.500 26l18-2z" fill="#ffb627" stroke="#ffb627" strokeWidth="8" />
      <path d="M32 7l7.500 17l18 2l-13.500 12.500l4 18.500L32 47l-16 10l4-18.500L6.500 26l18-2z" fill="none" />
      <Eye x={26.500} y={32} r={3} />
      <Eye x={37.500} y={32} r={3} />
      <Cheek x={22} y={38} />
      <Cheek x={42} y={38} />
      <Line d="M28 39q4 4 8 0" />
    </>
  ),
  // an open shell with its pearl: points were given
  counted: (
    <>
      <path d="M8 38C2 22 14 8 32 8s30 14 24 30z" fill="#ffc2b3" />
      <path d="M32 36V9M32 36L18 14M32 36l14-22M32 36L9 27M32 36l23-9" fill="none" stroke="#d9705c" />
      <path d="M8 38q24 26 48 0q-24 8-48 0z" fill="#ff9f8a" />
      <circle cx="32" cy="39" r="10" fill="#fff" />
      <circle cx="28.500" cy="35.500" r="2.500" fill="#cdeef5" stroke="none" />
      <path d="M52 6v10M47 11h10" stroke="#ffb627" strokeWidth="3" />
    </>
  ),
  // a shut shell, asleep: no points this time
  uncounted: (
    <>
      <path d="M8 40C4 22 16 12 32 12s28 10 24 28q-12 14-24 14T8 40z" fill="#b9cdd8" />
      <path d="M32 46V13M32 46L18 17M32 46l14-29M32 46L10 29M32 46l22-17" fill="none" stroke="#7e9aab" />
      <path d="M19 37q4 4 8 0M37 37q4 4 8 0" fill="none" />
    </>
  ),
};

export type Stat = keyof typeof drawings;

export const StatIcon = ({ kind }: { kind: Stat }) => (
  <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden="true" stroke={ink} strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round">
    {drawings[kind]}
  </svg>
);
