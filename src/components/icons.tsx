/**
 * Our own six icons: each one mixes speaking and the sea.
 * Outlines follow the text colour, so they work in light and dark.
 */
function Icon({ className = 'size-12', children }: { className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

type Props = { className?: string };

/** Book a seat: a beach chair waiting, with a speech bubble. */
export const SeatIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M10 14l22 30h-9L6 20z" fill="#ff7a59" />
    <path d="M14 19l18 25M23 44h19M12 56l26-22M32 44l8 12" />
    <path d="M38 8h16a5 5 0 015 5v9a5 5 0 01-5 5h-8l-7 6v-6h-1a5 5 0 01-5-5v-9a5 5 0 015-5z" fill="#7fd1d8" />
    <path d="M40 18h12" stroke="#0b2a42" />
    <path d="M5 60q6-4 12 0t12 0t12 0t12 0" stroke="#0e7c86" />
  </Icon>
);

/** The live room: two voices, each carrying a wave. */
export const TalkIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M10 7h26a6 6 0 016 6v13a6 6 0 01-6 6H21l-11 9v-9a6 6 0 01-6-6V13a6 6 0 016-6z" fill="#0e7c86" />
    <path d="M11 20q4-7 8 0t8 0t8-2" stroke="#fff" />
    <path d="M32 27h22a6 6 0 016 6v11a6 6 0 01-6 6v8l-10-8H32a6 6 0 01-6-6V33a6 6 0 016-6z" fill="#ff7a59" />
    <path d="M33 39q3-6 7 0t7 0t6-2" stroke="#fff" />
  </Icon>
);

/** Grow and earn: the pearl found in an open shell. */
export const PearlIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M32 36C16 36 6 28 6 18q7 3 10-6q7 7 9-3q4 7 7 7t7-7q2 10 9 3q3 9 10 6c0 10-10 18-26 18z" fill="#ff7a59" />
    <path d="M32 33V20M25 32l-7-13M39 32l7-13" stroke="#fff" />
    <path d="M8 40q24 34 48 0q-24 12-48 0z" fill="#7fd1d8" />
    <circle cx="32" cy="40" r="9" fill="#fff" />
    <path d="M28 38q1-3 4-3" stroke="#7fd1d8" />
    <path d="M54 34v8M50 38h8" stroke="#ffb627" />
  </Icon>
);

/** The problem: words that stay silent and sink. */
export const SilentIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M17 14h30a7 7 0 017 7v15a7 7 0 01-7 7H32l-12 10V43h-3a7 7 0 01-7-7V21a7 7 0 017-7z" fill="#cfe3e9" />
    <g fill="#0b2a42" stroke="none">
      <circle cx="22" cy="28" r="3" />
      <circle cx="32" cy="28" r="3" />
      <circle cx="42" cy="28" r="3" />
    </g>
    <path d="M4 44q7-6 14 0t14 0t14 0t14 0v14H4z" fill="#0e7c86" fillOpacity="0.65" stroke="none" />
    <path d="M4 44q7-6 14 0t14 0t14 0t14 0" stroke="#0e7c86" />
    <circle cx="52" cy="10" r="3" />
    <circle cx="58" cy="3" r="1.5" />
  </Icon>
);

/** Our purpose: a lighthouse that helps people find their way. */
export const LighthouseIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M22 14L4 8M22 20L5 26M42 14l18-6M42 20l17 6" stroke="#ffb627" />
    <path d="M24 26h16l5 28H19z" fill="#fff" />
    <path d="M22.5 34h19l1.5 9H21z" fill="#ff7a59" />
    <path d="M24 13h16v13H24z" fill="#ffd166" />
    <path d="M22 13q10-14 20 0z" fill="#ff7a59" />
    <path d="M21 26h22" />
    <path d="M6 58q6-5 13 0t13 0t13 0t13 0" stroke="#0e7c86" />
  </Icon>
);

/** Our vision: a voice rising over the sea like the sun. */
export const DawnIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M32 3v6M11 12l5 5M53 12l-5 5M3 32h7M54 32h7" stroke="#ffb627" />
    <path d="M32 15c11 0 19 8 19 17s-8 17-19 17q-4 0-8-1l-10 5 2-10q-3-5-3-11c0-9 8-17 19-17z" fill="#ffd166" />
    <path d="M24 30q8 10 16 0" stroke="#0b2a42" />
    <path d="M4 46q7-6 14 0t14 0t14 0t14 0v16H4z" fill="#0e7c86" />
    <path d="M10 55q5-4 10 0M38 56q5-4 10 0" stroke="#7fd1d8" />
  </Icon>
);

/** A lucky point: a four-pointed sparkle, in the amber the legendary tag uses. */
export const LuckyIcon = ({ className = 'size-9' }: Props) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path d="M16 2.500l3.700 9.800L29.500 16l-9.800 3.700L16 29.500l-3.700-9.800L2.500 16l9.800-3.700z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.600" strokeLinejoin="round" />
    <path d="M16 8.500l1.600 5.900L23.500 16l-5.900 1.600L16 23.500l-1.600-5.900L8.500 16l5.900-1.600z" fill="#fff7d6" />
  </svg>
);
