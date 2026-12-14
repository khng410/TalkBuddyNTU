/** The rules behind the scenery. No server-only: the browser uses them too. */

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

export const seatsLeft = (seats: number, taken: number) => (taken >= seats ? 'Full' : `${seats - taken} of ${seats} left`);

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
