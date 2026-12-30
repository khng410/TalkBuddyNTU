/** The rules behind the scenery. No server-only: the browser uses them too. */
import { EN, type T } from './lang';

const phases = ['dawn', 'day', 'sunset', 'night'] as const;
export type SeaPhase = (typeof phases)[number];

/** The time of day in Nha Trang, whatever zone the device is set to. Vietnam has no summer time. */
export function seaPhase(now: Date): SeaPhase {
  const hour = (now.getUTCHours() + 7) % 24;
  if (hour < 5 || hour >= 19) return 'night';
  if (hour < 8) return 'dawn';
  return hour < 17 ? 'day' : 'sunset';
}

export const asPhase = (value: string | null): SeaPhase | null => phases.find((p) => p === value) ?? null;

export const seatsLeft = (seats: number, taken: number, t: T = EN) => (taken >= seats ? t('Full', 'Hết chỗ') : t(`${seats - taken} of ${seats} left`, `Còn ${seats - taken}/${seats} chỗ`));

export type Animal = 'turtle' | 'fish' | 'crab' | 'dolphin' | 'whale' | 'octopus';

// a Map, not an object: a tutor types the language, and "constructor" must not find anything
const animals = new Map<string, Animal>([
  ['english', 'dolphin'],
  ['japanese', 'fish'],
  ['chinese', 'turtle'],
  ['korean', 'crab'],
  ['french', 'octopus'],
]);

/** Each language has its sea animal; any other language gets the whale. */
export const animalFor = (language: string): Animal => animals.get(language.trim().toLowerCase()) ?? 'whale';

export type Drawn = Animal | 'wave' | 'star' | 'ticket';

// shop items are saved as emoji; these are the ones we have our own drawing for
const drawings = new Map<string, Drawn>([
  ['🐬', 'dolphin'],
  ['🐟', 'fish'],
  ['🐠', 'fish'],
  ['🐢', 'turtle'],
  ['🦀', 'crab'],
  ['🐙', 'octopus'],
  ['🐳', 'whale'],
  ['🐋', 'whale'],
  ['🌊', 'wave'],
  ['⭐', 'star'],
  ['🎟', 'ticket'],
]);

/** Which drawing stands for this emoji, if any. U+FE0F only asks for the colour form, so it is ignored. */
export const drawnLook = (look: string): Drawn | null => drawings.get(look.replaceAll('\uFE0F', '')) ?? null;

export const pointsShort = (price: number, balance: number) => Math.max(0, price - balance);
