import { graphemes, parseLook, writeLook, type Design } from '@/lib/look';
import { drawnLook, type Drawn } from '@/lib/sea';
import { Cheek, Eye, Line, SeaAnimal } from './animals';
import { cn } from '@/lib/utils';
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

type Layer = { e: string; s: number; x: number; y: number; move: string; delay?: string };

// Two emoji that belong together are built into one new picture: one behind, one in front, each moving its own way.
// Sizes and places are in percent of the picture's width. Any other pair gets the first big behind and the second small in front.
export const combos: Record<string, Layer[]> = {
  '🌈👑': [{ e: '🌈', s: 84, x: 50, y: 62, move: 'combo-pulse' }, { e: '👑', s: 46, x: 50, y: 30, move: 'combo-bob' }],
  '🔱👑': [{ e: '🔱', s: 78, x: 50, y: 58, move: 'combo-sway' }, { e: '👑', s: 52, x: 50, y: 30, move: 'combo-bob' }],
  '🔥🦅': [{ e: '🔥', s: 80, x: 50, y: 62, move: 'combo-flicker' }, { e: '🦅', s: 54, x: 50, y: 44, move: 'combo-bob' }],
  '🦑🌊': [{ e: '🌊', s: 80, x: 50, y: 74, move: 'combo-sway' }, { e: '🦑', s: 56, x: 50, y: 40, move: 'combo-bob' }],
  '🐳✨': [
    { e: '🐳', s: 66, x: 50, y: 54, move: 'combo-bob' },
    { e: '✨', s: 34, x: 20, y: 24, move: 'combo-twinkle' },
    { e: '✨', s: 26, x: 82, y: 28, move: 'combo-twinkle', delay: '0.7s' },
    { e: '✨', s: 22, x: 78, y: 82, move: 'combo-twinkle', delay: '1.3s' },
  ],
  '🌟✨': [
    { e: '🌟', s: 62, x: 50, y: 52, move: 'combo-pulse' },
    { e: '✨', s: 34, x: 22, y: 24, move: 'combo-twinkle' },
    { e: '✨', s: 28, x: 80, y: 30, move: 'combo-twinkle', delay: '0.8s' },
    { e: '✨', s: 22, x: 76, y: 82, move: 'combo-twinkle', delay: '1.4s' },
  ],
  '☄️👑': [{ e: '☄️', s: 78, x: 40, y: 54, move: 'combo-streak' }, { e: '👑', s: 46, x: 62, y: 42, move: 'combo-bob' }],
  '🎩✨': [
    { e: '🎩', s: 58, x: 50, y: 56, move: 'combo-bob' },
    { e: '✨', s: 38, x: 22, y: 26, move: 'combo-twinkle' },
    { e: '✨', s: 28, x: 80, y: 32, move: 'combo-twinkle', delay: '0.6s' },
    { e: '✨', s: 24, x: 74, y: 82, move: 'combo-twinkle', delay: '1.2s' },
  ],
};

function Combo({ look, className }: { look: string; className: string }) {
  const [first, second] = [...new Intl.Segmenter().segment(look)].map((g) => g.segment);
  const layers = combos[look] ?? [{ e: first, s: 92, x: 46, y: 50, move: 'combo-bob' }, { e: second, s: 46, x: 74, y: 74, move: 'combo-twinkle' }];
  return (
    <span aria-hidden="true" className={cn('@container relative block', className)}>
      {layers.map((l, i) => (
        <span key={i} className="absolute block leading-none" style={{ left: `${l.x}%`, top: `${l.y}%`, translate: '-50% -50%', fontSize: `${l.s}cqw` }}>
          <span className={cn('block', l.move)} style={{ animationDelay: l.delay }}>
            {l.e}
          </span>
        </span>
      ))}
    </span>
  );
}

const headwear = ['👑', '🎩', '🎓', '👒', '🧢', '🤠', '🎅', '⛑️', '🪖'];

/** A hat made of two emoji, as worn: the hat goes on the head and the other one becomes a glow behind the person. */
export function splitHat(look: string) {
  const design = parseLook(look);
  const parts = graphemes(design ? (design.e ?? '') : look);
  if (parts.length !== 2) return { hat: look, aura: undefined };
  const hat = parts.find((p) => headwear.includes(p)) ?? parts[0];
  return { hat: design ? writeLook({ ...design, e: hat }) : hat, aura: parts.find((p) => p !== hat) };
}

/** A designed look: an uploaded picture or emoji, with its own background, glow and motion. It fills whatever size it is given. */
function Designed({ design: { e = '', pic, bg, glow, move }, className }: { design: Design; className: string }) {
  const one = graphemes(e).length === 1;
  return (
    <span aria-hidden="true" className={cn('@container relative grid shrink-0 place-items-center rounded-full', className)} style={{ background: bg }}>
      {/* the glow is on the outer layer so that it follows the picture's outline and the motion does not fight it */}
      <span className="grid size-full place-items-center" style={{ filter: glow && `drop-shadow(0 0 4px ${glow}) drop-shadow(0 0 9px ${glow})` }}>
        <span className={cn('grid place-items-center leading-none', bg ? 'size-[80%]' : 'size-full', move && `combo-${move}`)}>
          {pic ? (
            // eslint-disable-next-line @next/next/no-img-element -- our own 256 px picture
            <img src={`/api/item-picture/${pic}`} alt="" className="size-full object-contain" />
          ) : one && !drawnLook(e) ? (
            <span style={{ fontSize: bg ? '60cqw' : '80cqw' }}>{e}</span>
          ) : (
            <ShopArt look={e} className="size-full" />
          )}
        </span>
      </span>
    </span>
  );
}

/** What a shop item looks like: our drawing when we have one, else the emoji the admin typed (two make one combined picture). */
export function ShopArt({ look, className = 'size-16', emojiClass }: { look: string; className?: string; emojiClass?: string }) {
  const design = parseLook(look);
  if (design) return <Designed design={design} className={className} />;
  const kind = drawnLook(look);
  const parts = graphemes(look).length;
  if (!kind && parts === 2) return <Combo look={look} className={className} />;
  if (!kind) return look ? <span aria-hidden="true" className={emojiClass ?? 'max-w-full text-center text-5xl leading-none wrap-anywhere sm:text-6xl'}>{look}</span> : <PearlIcon className={className} />;
  if (!isThing(kind)) return <SeaAnimal kind={kind} className={className} />;
  const Drawing = things[kind];
  return (
    <svg viewBox="0 0 64 64" className={`overflow-visible ${className}`} aria-hidden="true" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round">
      <Drawing />
    </svg>
  );
}
