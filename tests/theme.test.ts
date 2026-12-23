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
  ['night (the dark theme)', 'html.dark .sea-scene {'],
])('sky text is readable at %s', (_, selector) => {
  const block = css.split(`\n${selector}`)[1]?.split('}')[0] ?? '';
  const colours = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  for (const sky of ['sky-top', 'sky-low']) {
    const [light, dark] = [luminance(colours[sky]), luminance(colours['sky-text'])].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05), `sky-text on ${sky}`).toBeGreaterThanOrEqual(4.5);
  }
});

test.each(['.ink', '.dark .ink'])('the print is readable in %s', (selector) => {
  const read = (from: string) => {
    const block = css.split(`\n${from} {`)[1].split('\n}')[0];
    return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  };
  const ink = read(selector);
  const theme = read(`${selector}-theme`);
  const pairs = [
    ...['ink', 'wet', 'soft', 'wrong'].map((k) => [k, ink.paper, ink[k]]),
    ['on-deep', ink.deep, ink['on-deep']], ['button', ink.red, '#f4ead3'], ['button that waits', '#6b4a3f', '#f4ead3'],
    ...Object.keys(theme).filter((k) => k.endsWith('-foreground')).map((k) => [k, theme[k.slice(0, -'-foreground'.length)], theme[k]]),
    ...['foreground', 'primary', 'muted-foreground', 'destructive'].flatMap((k) => [[`${k} on paper`, ink.paper, theme[k]], [`${k} on card`, theme.card, theme[k]]]),
  ];
  for (const [name, back, front] of pairs) {
    const [light, dark] = [luminance(back), luminance(front)].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05), name).toBeGreaterThanOrEqual(4.5);
  }
});
