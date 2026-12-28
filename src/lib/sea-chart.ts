import { LANGUAGES, LEVELS } from './tutor-options';

type Spot = { language: string; level: string };
type Class = Spot & { id: string };

/** Where a class lies on the chart, or null when its language or level is not one we draw. */
export function place(m: Spot): Spot | null {
  const typed = m.language.trim().toLowerCase();
  // "EN": how the first classes were written
  const language = LANGUAGES.find((l) => l.toLowerCase() === (typed === 'en' ? 'english' : typed));
  const level = LEVELS.find((l) => l === m.level.trim().toUpperCase());
  return language && level ? { language, level } : null;
}

export const samePlace = (a: Spot | null, b: Spot | null) => !!a && !!b && a.language === b.language && a.level === b.level;

/** 0 sand, 1 a palm, 2 an umbrella, 3 a hut: at 1, 2, 4 and 8 classes. */
export const islandSize = (classes: number) => [2, 4, 8].filter((n) => classes >= n).length;

/** `been`: classes attended as a student, newest first. `booked` and `open` (a free seat, not booked, not one's own): soonest first. */
export function seaChart(been: Class[], booked: Class[], open: Class[]) {
  if (!been.length) return null;
  const at = (list: Class[], spot: Spot) => list.filter((m) => samePlace(place(m), spot));
  const languages = (list: Class[]) => list.flatMap((m) => place(m)?.language ?? []);
  const known = new Set(languages([...been, ...booked]));
  const fresh = languages(open).find((l) => !known.has(l));
  // no boat when the latest class is not one we draw
  const latest = place(been[0]);
  const coasts = [...LANGUAGES.filter((l) => known.has(l)), ...(fresh ? [fresh] : [])].map((language) => ({
    language,
    isNew: language === fresh,
    cells: LEVELS.map((level) => {
      const spot = { language, level };
      const flags = at(booked, spot);
      // the finder compares the words as the tutor typed them, so count only what its link will show
      const rings = at(open, spot).filter((m, _, [first]) => m.language === first.language && m.level === first.level);
      return {
        level,
        been: at(been, spot).length,
        latest: samePlace(latest, spot),
        booked: flags.length ? { id: flags[0].id, count: flags.length } : null,
        open: rings.length ? { href: `/meetings?${new URLSearchParams({ language: rings[0].language, level: rings[0].level })}`, count: rings.length } : null,
      };
    }),
  }));
  return coasts.length ? { coasts, elsewhere: been.filter((m) => !place(m)).length } : null;
}

export type Chart = NonNullable<ReturnType<typeof seaChart>>;
