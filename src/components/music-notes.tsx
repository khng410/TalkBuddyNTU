/** Three small notes rising, only while music plays; the parent says where from. */
export const MusicNotes = ({ className }: { className: string }) => (
  <span aria-hidden="true" className={`music-notes pointer-events-none absolute ${className}`}>
    {[0, 1, 2].map((i) => (
      <svg key={i} viewBox="0 0 12 16" className="music-note absolute bottom-0 left-0 h-4 w-3" style={{ animationDelay: `${i * 0.9}s`, '--way': `${[8, -6, 14][i]}px` } as React.CSSProperties}>
        <path d="M4.500 13V2.500q3 .5 5 3.500" fill="none" stroke="var(--note, var(--sky-text))" strokeWidth="1.600" strokeLinecap="round" />
        <ellipse cx="3" cy="13" rx="2.400" ry="1.800" fill="var(--note, var(--sky-text))" />
      </svg>
    ))}
  </span>
);
