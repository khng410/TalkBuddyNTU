/** The dearest item in the shop (a mythic one); the right end of the price slider. */
export const TOP = 10000;

// A straight track would squeeze every cheap item into its first sliver, so the track is curved: position 0 to 100, points = TOP * (position / 100)^2.
export const pointsAt = (position: number) => {
  const points = TOP * (position / 100) ** 2;
  // tidy numbers on the label; below 100 every point still counts
  return points < 100 ? Math.round(points) : Math.round(points / 10) * 10;
};

export const positionOf = (points: number) => Math.round(100 * Math.sqrt(Math.min(TOP, Math.max(0, points)) / TOP));
