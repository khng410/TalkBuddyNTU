export type Box = { left: number; top: number; right: number; bottom: number };

/**
 * A random trip for Gió: out along one lane of the sky and back. It picks a lane and a direction whose whole
 * path stays clear of the sun (with a margin), or gives up (null) so she stays put.
 * `from` is her box, `sky` the box she may use, `sun` where the sun is, if it is shown.
 */
export function planFlight(from: Box, sky: Box, sun: Box | null, random: () => number = Math.random, margin = 14) {
  const high = from.bottom - from.top;
  const wide = from.right - from.left;
  const lanes = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8].sort(() => random() - 0.5);
  const dirs = random() < 0.5 ? [1, -1] : [-1, 1];
  for (const dir of dirs) {
    const reach = dir > 0 ? sky.right - 8 - from.right : from.left - (sky.left + 8);
    if (reach < 60) continue;
    const dx = dir * reach * (0.6 + random() * 0.4);
    for (const lane of lanes) {
      const top = sky.top + lane * (sky.bottom - sky.top - high);
      const path: Box = {
        left: Math.min(from.left, from.left + dx),
        right: Math.max(from.right, from.right + dx),
        top: Math.min(top, from.top),
        bottom: from.bottom,
      };
      const hits = sun && path.left < sun.right + margin && path.right > sun.left - margin && path.top < sun.bottom + margin && path.bottom > sun.top - margin;
      if (!hits && wide > 0) return { dx, dy: top - from.top, dir };
    }
  }
  return null;
}
