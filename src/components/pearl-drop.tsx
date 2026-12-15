'use client';
import { useEffect, useState } from 'react';

type Props = { points: number; waiting?: boolean; once?: string };

/**
 * What a class gave you, shown for three seconds: a pearl a point dropping into a jar, a word that they are on
 * their way, or a good-luck note when there are none. With `once`, it plays one time per tab for that name.
 */
export function PearlDrop({ points, waiting, once }: Props) {
  const [shown, setShown] = useState(false);
  // a new key when the points arrive, so they get their own show after the "coming" one
  const key = once && `${once}:${points}:${waiting ? 'waiting' : 'done'}`;

  useEffect(() => {
    const open = setTimeout(() => {
      try {
        if (key && sessionStorage.getItem(key)) return;
        if (key) sessionStorage.setItem(key, '1');
      } catch {
        // storage blocked: it plays on every visit
      }
      setShown(true);
    });
    const close = setTimeout(() => setShown(false), 3000);
    return () => {
      clearTimeout(open);
      clearTimeout(close);
    };
  }, [key]);

  if (!shown) return null;
  // one pearl a point, up to what the jar holds; five to a row, from the bottom
  const pearls = Math.min(Math.max(points, 0), 25);
  const says = points > 0 ? `+${points} points` : waiting ? 'Your pearls are on the way!' : 'No pearls this time. Good luck next time!';

  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
      <button type="button" data-slot="button" onClick={() => setShown(false)} title="Close" className="pearl-card bg-card text-card-foreground pointer-events-auto grid cursor-pointer justify-items-center gap-2 rounded-3xl border-2 px-8 py-5 text-center shadow-2xl">
        <svg viewBox="0 0 120 140" className="h-48 overflow-visible" aria-hidden="true">
          <path d="M32 14h56v12q22 10 22 34v56q0 18-18 18H28q-18 0-18-18V60q0-24 22-34z" fill="var(--sea-water)" fillOpacity="0.12" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" />
          <rect x="28" y="6" width="64" height="12" rx="5" fill="#c99a62" stroke="#8a5a3b" strokeWidth="2" />
          <path d="M22 62q-2 20 0 48" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="4" strokeLinecap="round" />
          {Array.from({ length: pearls }, (_, i) => (
            <g key={i} className="pearl" style={{ animationDelay: `${0.2 + i * (1.4 / pearls)}s` }}>
              <circle cx={24 + (i % 5) * 18} cy={122 - Math.floor(i / 5) * 17} r="8.5" fill="#fff" stroke="#9fbccb" strokeWidth="1.5" />
              <circle cx={21 + (i % 5) * 18} cy={119 - Math.floor(i / 5) * 17} r="2.5" fill="#cdeef5" />
            </g>
          ))}
          {points <= 0 && !waiting && (
            // a little rolled note
            <g className="pearl" style={{ animationDelay: '0.4s', animationDuration: '1.4s' }}>
              <g transform="rotate(-8 60 100)" stroke="#8a5a3b" strokeWidth="1.5">
                <rect x="28" y="82" width="64" height="40" rx="3" fill="#fff4d6" />
                <text x="60" y="99" textAnchor="middle" fontSize="11" fontWeight="700" fill="#24455c" stroke="none">Good luck</text>
                <text x="60" y="113" textAnchor="middle" fontSize="11" fontWeight="700" fill="#24455c" stroke="none">next time!</text>
              </g>
            </g>
          )}
        </svg>
        <span role="status" className="max-w-52 text-lg font-extrabold">{says}</span>
      </button>
    </div>
  );
}
