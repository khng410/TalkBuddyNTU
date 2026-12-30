import { count } from './count';
import { EN, type T } from './lang';
// Gió's island grows with the points someone has earned in all (spending in the shop does not shrink it).
const steps = [10, 30, 60, 100, 150];
const names = ['a bare sandbank', 'a palm', 'a palm and an umbrella', 'a palm, an umbrella and a hut', 'a palm, an umbrella, a hut and a crab', 'everything, with a chest of pearls'];

const namesVi = ['một doi cát trống', 'một cây dừa', 'một cây dừa và chiếc ô', 'một cây dừa, chiếc ô và túp lều', 'một cây dừa, chiếc ô, túp lều và chú cua', 'đủ cả, cùng một rương ngọc trai'];

export const maxTier = steps.length;
/** 0 to 5: how many of the steps the points have reached. */
export const tierFor = (points: number) => steps.filter((step) => points >= step).length;
/** "Island level 2 of 5 · 45 points · next at 60" */
export const islandLine = (points: number, t: T = EN) => {
  const tier = tierFor(points);
  return t(
    `Island level ${tier} of ${maxTier} · ${count(points, 'point')}${tier < maxTier ? ` · next at ${steps[tier]}` : ''}`,
    `Đảo cấp ${tier}/${maxTier} · ${points} điểm${tier < maxTier ? ` · lên cấp khi đạt ${steps[tier]}` : ''}`,
  );
};
export const islandHas = (tier: number, t: T = EN) => {
  const at = Math.min(Math.max(tier, 0), maxTier);
  return t(names[at], namesVi[at]);
};
