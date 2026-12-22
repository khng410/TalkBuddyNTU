import { count } from './count';
// Gió's island grows with the points someone has earned in all (spending in the shop does not shrink it).
const steps = [10, 30, 60, 100, 150];
const names = ['a bare sandbank', 'a palm', 'a palm and an umbrella', 'a palm, an umbrella and a hut', 'a palm, an umbrella, a hut and a crab', 'everything, with a chest of pearls'];

export const maxTier = steps.length;
/** 0 to 5: how many of the steps the points have reached. */
export const tierFor = (points: number) => steps.filter((step) => points >= step).length;
/** "Island level 2 of 5 · 45 points · next at 60" */
export const islandLine = (points: number) => {
  const tier = tierFor(points);
  return `Island level ${tier} of ${maxTier} · ${count(points, 'point')}${tier < maxTier ? ` · next at ${steps[tier]}` : ''}`;
};
export const islandHas = (tier: number) => names[Math.min(Math.max(tier, 0), maxTier)];
