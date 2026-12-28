'use client';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Gull } from '@/components/gull';
import { Section } from '@/components/section';
import { saveLevel, useSavedLevel } from '@/components/speak-level';
import type { Level, Topic } from '@/lib/talks';

export function Choose({ topics, levels }: { topics: Topic[]; levels: Level[] }) {
  const saved = useSavedLevel();
  const [chosen, setChosen] = useState('');
  // the level of the daily challenge is remembered in the same place, and may be one that has no talks yet
  const level = levels.find((l) => l === (chosen || saved)) ?? 'B1';
  return (
    <>
      <div className="flex items-center gap-4">
        <Gull pose="wait" className="size-16 shrink-0" />
        <p className="m-0">Practise speaking on your own. Gió has 4 questions for you: answer aloud, listen to yourself, then compare with a sample answer.</p>
      </div>
      <Section title="Choose a topic">
        {levels.length > 1 ? (
          <label className="flex items-center gap-2">
            Level
            <select value={level} onChange={(e) => { saveLevel(e.target.value); setChosen(e.target.value); }}>
              {levels.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
        ) : (
          <p className="text-muted-foreground m-0 text-sm">Level {level}</p>
        )}
        <ul className="m-0 mt-3 grid list-none gap-2 p-0 sm:grid-cols-2">
          {topics.map((t) => (
            <li key={t.id}>
              <Link href={`/speak?topic=${t.id}&level=${level}`} className="bg-secondary text-secondary-foreground flex min-h-12 items-center justify-between gap-2 rounded-xl px-4 font-semibold no-underline hover:underline">
                {t.label} <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
