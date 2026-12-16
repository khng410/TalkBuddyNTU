'use client';
import { useState } from 'react';

/** A creature of the reef: tap it and it moves (one of Gió's moves) while something floats up from it. */
export function Tap({ label, move, bits, className, children }: { label: string; move: string; bits: string; className: string; children: React.ReactNode }) {
  const [taps, setTaps] = useState(0);
  return (
    <button
      type="button"
      data-slot="button"
      aria-label={label}
      onClick={() => setTaps(taps + 1)}
      className={`focus-visible:ring-ring/50 pointer-events-auto cursor-pointer touch-manipulation rounded-lg border-0 bg-transparent p-0 outline-none select-none focus-visible:ring-3 ${className}`}
    >
      {/* a new key at each tap starts the move again */}
      <span key={taps} className={`relative block size-full ${taps ? move : ''}`}>
        {children}
      </span>
      {taps > 0 && (
        <span key={`bits${taps}`} aria-hidden="true" className="pointer-events-none absolute inset-0">
          {[0, 40, 78].map((left, i) => (
            <span key={left} className="gio-bit absolute top-0 text-sm" style={{ left: `${left}%`, animationDelay: `${i * 0.12}s` }}>
              {bits}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
