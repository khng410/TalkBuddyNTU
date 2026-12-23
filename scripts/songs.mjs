// Makes the site's sound files from songs downloaded from incompetech.com (macOS only: it uses afconvert).
//   node scripts/songs.mjs <folder with "Title.mp3" files> <folder for the .m4a files>
// Evens out the volume, shrinks each song to 96 kbps, and writes how loud it is, ten times a second, to src/lib/song-levels.json.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const [from, to] = process.argv.slice(2);
if (!from || !to) throw new Error('usage: node scripts/songs.mjs <mp3 folder> <m4a folder>');
const RATE = 44100;
const LOUD = 0.1; // the average loudness every song is brought to (-20 dB)
const PEAK = 0.89; // but never so loud that it distorts
// the same as fileOf() in src/lib/songs.ts
const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const work = await mkdtemp(join(tmpdir(), 'songs-'));
await mkdir(to, { recursive: true });

async function make(file) {
  const name = slug(basename(file, '.mp3'));
  const wav = join(work, `${name}.wav`);
  await run('afconvert', ['-f', 'WAVE', '-d', `LEI16@${RATE}`, '-c', '2', join(from, file), wav]);
  const bytes = await readFile(wav);
  const start = bytes.indexOf('data', 12, 'latin1') + 8;
  const sound = new Int16Array(bytes.buffer.slice(bytes.byteOffset + start, bytes.byteOffset + start + Math.floor((bytes.length - start) / 4) * 4));

  const step = (RATE / 10) * 2;
  const loudness = [];
  let all = 0, peak = 1;
  for (let i = 0; i < sound.length; i += step) {
    let sum = 0;
    const end = Math.min(i + step, sound.length);
    for (let k = i; k < end; k++) {
      sum += sound[k] ** 2;
      peak = Math.max(peak, Math.abs(sound[k]));
    }
    all += sum;
    loudness.push(Math.sqrt(sum / (end - i)));
  }
  const gain = Math.min((LOUD * 32768) / Math.sqrt(all / sound.length), (PEAK * 32768) / peak);
  for (let i = 0; i < sound.length; i++) sound[i] = Math.round(sound[i] * gain);
  Buffer.from(sound.buffer).copy(bytes, start);
  await writeFile(wav, bytes);
  await run('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '96000', wav, join(to, `${name}.m4a`)]);
  await rm(wav);

  // each song on its own scale, so a quiet piano moves the sea as much as a band; the power lifts the middle, where most notes are
  const sorted = [...loudness].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.05)], high = sorted[Math.floor(sorted.length * 0.97)];
  const levels = loudness.map((l) => Math.round(Math.min(1, Math.max(0, (l - low) / (high - low || 1))) ** 0.7 * 35).toString(36)).join('');
  console.log(`${name}: ${Math.round(loudness.length / 10)} s, volume x${gain.toFixed(2)}`);
  return [name, levels];
}

try {
  const files = (await readdir(from)).filter((f) => f.endsWith('.mp3')).sort();
  if (!files.length) throw new Error(`no .mp3 files in ${from}`);
  const made = [];
  // four at a time
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f; (f = files.shift()); ) made.push(await make(f));
  }));
  // the songs not made this time keep theirs; tests/songs.test.ts names what is left over or missing
  const list = new URL('../src/lib/song-levels.json', import.meta.url);
  const all = { ...JSON.parse(await readFile(list, 'utf8')), ...Object.fromEntries(made) };
  await writeFile(list, JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
} finally {
  await rm(work, { recursive: true });
}
