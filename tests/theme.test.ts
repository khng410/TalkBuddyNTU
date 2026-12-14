import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test.each([':root', '.dark'])('theme colours are readable in %s', (selector) => {
  const block = css.split(`\n${selector} {`)[1].split('\n}')[0];
  const colours = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  const pairs = [['background', 'foreground'], ...Object.keys(colours).filter((k) => k.endsWith('-foreground')).map((k) => [k.slice(0, -'-foreground'.length), k])];
  expect(pairs.length).toBeGreaterThan(6);
  // links and helper text also sit straight on the page and on cards
  for (const surface of ['background', 'card']) pairs.push([surface, 'primary'], [surface, 'muted-foreground'], [surface, 'destructive']);
  for (const [back, front] of pairs) {
    const [light, dark] = [luminance(colours[back]), luminance(colours[front])].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05), `${front} on ${back}`).toBeGreaterThanOrEqual(4.5);
  }
});

test.each([
  ['day', '.sea-scene {'],
  ['dawn', "[data-sea='dawn'] .sea-scene {"],
  ['sunset', "[data-sea='sunset'] .sea-scene {"],
  // one rule, so the dark theme cannot drift from the night sky
  ['night and dark theme', "[data-sea='night'] .sea-scene,\nhtml.dark .sea-scene {"],
])('sky text is readable at %s', (_, selector) => {
  const block = css.split(`\n${selector}`)[1]?.split('}')[0] ?? '';
  const colours = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  for (const sky of ['sky-top', 'sky-low']) {
    const [light, dark] = [luminance(colours[sky]), luminance(colours['sky-text'])].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05), `sky-text on ${sky}`).toBeGreaterThanOrEqual(4.5);
  }
});
