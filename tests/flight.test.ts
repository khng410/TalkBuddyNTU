import { expect, test } from 'vitest';
import { planFlight } from '@/lib/flight';

const sky = { left: 0, top: 0, right: 400, bottom: 300 };
const from = { left: 300, top: 240, right: 348, bottom: 288 };

test('she never flies through the sun, whichever lane or way she picks', () => {
  const sun = { left: 40, top: 30, right: 110, bottom: 100 };
  for (let i = 0; i < 300; i++) {
    const plan = planFlight(from, sky, sun);
    if (!plan) continue;
    const left = Math.min(from.left, from.left + plan.dx);
    const right = Math.max(from.right, from.right + plan.dx);
    const top = Math.min(from.top, from.top + plan.dy);
    const touches = left < sun.right + 14 && right > sun.left - 14 && top < sun.bottom + 14 && from.bottom > sun.top - 14;
    expect(touches).toBe(false);
  }
});

test('she flies somewhere when the sun is away, and stays put when there is no room', () => {
  expect(planFlight(from, sky, null)).not.toBeNull();
  expect(planFlight(from, { left: 290, top: 0, right: 358, bottom: 300 }, null)).toBeNull();
});
