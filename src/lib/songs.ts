/** Kevin MacLeod's songs (incompetech.com, CC BY 4.0) by his own genres. After a change run scripts/songs.mjs and put the new files online. */
export const GENRES = {
  Classical: ['Gymnopedie No. 1', 'Prelude in C (BWV 846)', 'Cello Suite #1 in G - Prelude', 'Canon in D for Two Harps'],
  Contemporary: ['Morning', 'Clear Waters', 'Windswept', 'Summer Day'],
  Jazz: ['Night in Venice', 'Cool Vibes', 'Backbay Lounge', 'Lobby Time'],
  Latin: ['BossaBossa', 'Cuban Sandwich', 'Laid Back Guitars', 'Del Rio Bravo'],
  Electronica: ['Airship Serenity', 'Eternity', 'Digital Lemonade', 'Kawai Kitsune'],
  Pop: ['Sunshine', 'Clear Air', 'Life of Riley', 'Somewhere Sunny (ver 2)'],
  Reggae: ['Maccary Bay', 'Montego', 'Thief in the Night', 'Stealth Groover'],
  World: ['Senbazuru', 'Ishikari Lore', 'Finding Movement', 'Ripples'],
};
export type Genre = keyof typeof GENRES;

/** Where the sound files are: the public Vercel Blob store "music". */
const HOME = 'https://owid1wqw8ola3ifp.public.blob.vercel-storage.com';
/** "Cello Suite #1 in G - Prelude" is cello-suite-1-in-g-prelude.m4a; scripts/songs.mjs names them the same way. */
export const fileOf = (song: string) => song.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const urlOf = (song: string) => `${HOME}/${fileOf(song)}.m4a`;

export const isPrintPage = (path: string) => path === '/events' || path === '/wheel';

/** What plays on a page: nothing in a class room, else the genre the person chose, else the page's own. */
export function genreFor(path: string, chosen: string | null): Genre | null {
  if (/^\/meetings\/[^/]+\/room/.test(path)) return null;
  if (chosen && Object.hasOwn(GENRES, chosen)) return chosen as Genre;
  return isPrintPage(path) ? 'World' : 'Contemporary';
}

/** How loud a song is at a moment, 0 to 1: `levels` holds one character, 0 to z, for each tenth of a second. */
export const levelAt = (levels: string | undefined, seconds: number) => parseInt(levels?.[Math.floor(seconds * 10 + 1e-6)] ?? '0', 36) / 35;
