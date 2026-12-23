/**
 * Gió, our seagull: she waits on empty lists, flies while something loads and cheers on good news and sleeps at night.
 * Her colours are fixed, so she is the same bird day and night. She faces right.
 */
const ink = '#24455c';
const coral = '#ff7a59';
const grey = '#9fbccb';
const tip = '#4d6f86';

/** Gió's tuft: she is named after the wind. */
const Tuft = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}q-1-6 6-6.500M${x} ${y}q-4-4-8-2.500`} fill="none" />;

/** A long pointed wing with a dark tip, raised from the shoulder at (0,0), reaching up and back. */
const Wing = ({ fill }: { fill: string }) => (
  <>
    <path d="M7 2C5-10-6-21-26-23q7 5 8 11C-17-4-8 6 7 2z" fill={fill} />
    <path d="M-26-23q9 0 16 7l-7 8q0-2-1-4q-1-6-8-11z" fill={tip} />
  </>
);

/** A gull's long hooked beak with the little spot, its tip 11 units right of (x,y). */
const Beak = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {/* left open where it joins the head, so it grows out of her face */}
    <path d="M0 .500c5-1.500 10.500 .500 11.500 4.500q0 2.800-2 3q0-2-2.700-1.700q-3 .400-6.800-1.100" fill={coral} strokeWidth="1.200" />
    <circle cx="7" cy="4.600" r=".900" fill="#b83a2b" stroke="none" />
  </g>
);

function Waiting({ asleep = false }: { asleep?: boolean }) {
  return (
    <>
      {/* asleep she sits on her legs, eyes shut */}
      {!asleep && <path d="M27 49v8m-5 2q1-3 5-2q4-1 5 2zM39 49v8m-5 2q1-3 5-2q4-1 5 2z" fill={coral} stroke={coral} strokeWidth="2.500" />}
      <path d="M3 42c9-1 17-5 20-11c2-4 2-8 1.500-11C25 11 31 6 39 6s15 6 15 15c0 4-1 6 1 10c4 11-5 21-21 21c-11 0-19-3-23-7z" fill="#fff" />
      <path d="M14 38c7-9 20-10 28-3c-4 9-13 12-23 10L2 47q8-4 12-9z" fill={grey} />
      <path d="M2 47q8-4 12-9q1 5 6 7z" fill={tip} />
      <path d="M22 40q7 3 13-1" fill="none" />
      {asleep ? (
        <path d="M39.500 18q3.500 3.500 7 0" fill="none" />
      ) : (
        <>
          <g className="gio-pupil">
            <circle cx="43" cy="18" r="3.200" fill={ink} stroke="none" />
            <circle cx="44.200" cy="16.800" r="1.200" fill="#fff" stroke="none" />
          </g>
        </>
      )}
      <ellipse cx="40" cy="26" rx="3.500" ry="2.300" fill={coral} opacity="0.450" stroke="none" />
      <Beak x={52} y={17.5} />
      <Tuft x={37} y={6} />
    </>
  );
}

function Flying() {
  return (
    <g transform="translate(-1.5 0)">
      {/* the far wing, a little behind the near one */}
      <g transform="translate(40 32) rotate(14) scale(0.9)">
        <g className="sea-flap" style={{ transformOrigin: '85% 100%' }}>
          <Wing fill={tip} />
        </g>
      </g>
      <path d="M2 34l12 2c6-5 14-8 22-9c2-6 7-10 13-9c7 1 10 7 8 14c-3 11-13 17-27 16c-8-1-13-3-17-6l-11 1l6-4z" fill="#fff" />
      <path d="M22 46l-7 4m11-3l-5 5" stroke={coral} strokeWidth="2.500" />
      <circle cx="49" cy="26" r="2.800" fill={ink} stroke="none" />
      <circle cx="50" cy="25" r="1" fill="#fff" stroke="none" />
      <ellipse cx="46" cy="33" rx="3" ry="2" fill={coral} opacity="0.450" stroke="none" />
      <Beak x={54} y={24} />
      <Tuft x={47} y={18} />
      <g transform="translate(33 36)">
        <g className="sea-flap" style={{ transformOrigin: '85% 100%' }}>
          <Wing fill={grey} />
        </g>
      </g>
    </g>
  );
}

export type Mood = 'happy' | 'love' | 'surprised' | 'dizzy';

/** The front-facing eyes for each mood. */
function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'love') {
    return (
      <g fill="#ff4d6d" stroke="none">
        {[24.5, 39.5].map((x) => (
          <path key={x} d={`M${x} 28.500l-4.500-4.300q-2.500-3.500 1-5q2.500-.800 3.500 1.800q1-2.600 3.500-1.800q3.500 1.500 1 5z`} />
        ))}
      </g>
    );
  }
  if (mood === 'surprised') {
    return (
      <>
        {[24.5, 39.5].map((x) => (
          <g key={x}>
            <circle cx={x} cy="23" r="4.500" fill="#fff" />
            <circle cx={x} cy="23" r="2" fill={ink} stroke="none" />
          </g>
        ))}
      </>
    );
  }
  if (mood === 'dizzy') return <path d="M21 20l7 7m0-7l-7 7M36 20l7 7m0-7l-7 7" fill="none" strokeWidth="2.500" />;
  return <path d="M21 25q3.500-5 7 0M36 25q3.500-5 7 0" fill="none" strokeWidth="2.500" />;
}

function Cheering({ mood = 'happy' }: { mood?: Mood }) {
  return (
    <g className="sea-cheer">
      <path d="M26 50l-3 7m-5 1q2-3 5-1q4 0 4 3zM38 50l3 7m-4 3q0-3 4-3q3-2 5 1z" fill={coral} stroke={coral} strokeWidth="2.500" />
      {/* both wings thrown up, mirrored */}
      <g transform="translate(18 35) rotate(4) scale(0.8)">
        <Wing fill={grey} />
      </g>
      <g transform="translate(46 35) scale(-0.8 0.8) rotate(4)">
        <Wing fill={grey} />
      </g>
      <path d="M32 10c11 0 17 8 17 18c0 4 1 6 2 10c1 9-7 15-19 15s-20-6-19-15c1-4 2-6 2-10c0-10 6-18 17-18z" fill="#fff" />
      <Eyes mood={mood} />
      <ellipse cx="21" cy="31" rx="3.500" ry="2.300" fill={coral} opacity="0.450" stroke="none" />
      <ellipse cx="43" cy="31" rx="3.500" ry="2.300" fill={coral} opacity="0.450" stroke="none" />
      {mood === 'surprised' ? (
        <ellipse cx="32" cy="34" rx="4.500" ry="5.500" fill={coral} />
      ) : mood === 'dizzy' ? (
        <path d="M25 34q3.500-4 7 0t7 0" fill="none" />
      ) : (
        <>
          <path d="M26 30q6-4 12 0q-2 9-6 10q-4-1-6-10z" fill={coral} />
          <path d="M27 31q5 2 10 0" fill="none" strokeWidth="1.200" />
        </>
      )}
      <Tuft x={31} y={10} />
      <path d="M8 46l-5 2m7 4l-3 4M56 46l5 2m-7 4l3 4" stroke="#ffb627" strokeWidth="2.500" />
    </g>
  );
}

const Sleeping = () => <Waiting asleep />;

const poses = { wait: Waiting, fly: Flying, cheer: Cheering, sleep: Sleeping };

export function Gull({ pose, className = 'size-12', mood, shades, tired, headphones }: { pose: keyof typeof poses; className?: string; mood?: Mood; shades?: boolean; tired?: boolean; headphones?: boolean }) {
  const Pose = poses[pose];
  return (
    <svg viewBox="0 0 64 64" className={`overflow-visible ${className}`} aria-hidden="true" stroke={ink} strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">
      {pose === 'cheer' ? <Cheering mood={mood} /> : <Pose />}
      {/* a tired Gió: heavy lids over the eye and a slow nod */}
      {tired && pose === 'wait' && (
        <g>
          <path d="M39.400 18.200a3.600 3.600 0 0 1 7.200 0z" fill="#fff" />
          <path d="M39.400 18.200h7.200" fill="none" strokeWidth="1.400" />
        </g>
      )}
      {/* sunglasses, over the eye wherever the pose puts it: (43, 18) sitting, (49, 26) flying */}
      {shades && (pose === 'fly' || pose === 'wait') && (
        <g transform={pose === 'fly' ? 'translate(6 8)' : undefined} fill={ink} stroke={ink}>
          <path d="M39.200 14.600h8.400v4q0 2.800-2.800 2.800h-2.800q-2.800 0-2.800-2.800z" />
          <path d="M39.200 15.600L35.500 14.800" fill="none" />
          <path d="M40.800 16.400h2.800" stroke="#8fd3f4" strokeWidth="1" />
        </g>
      )}
      {/* headphones, shown by globals.css while music plays: a band over her head and a cup on the near side */}
      {headphones && pose !== 'cheer' && (
        <g className="gio-headphones" transform={pose === 'fly' ? 'translate(7 9.500) scale(0.950)' : undefined}>
          <path d="M31 21C28 3 48 1 51 13" fill="none" strokeWidth="5" />
          <path d="M31 21C28 3 48 1 51 13" fill="none" stroke="#ffb627" strokeWidth="2.400" />
          <rect x="27.500" y="15.500" width="8.500" height="12" rx="4" fill="#ffb627" />
          <path d="M31.700 18.500v6" />
        </g>
      )}
    </svg>
  );
}
