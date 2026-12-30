/** Speech bubble, wave and coral dot. The same drawing is in app/icon.svg. */
export function Mark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M5 5h18a4 4 0 014 4v10a4 4 0 01-4 4H13l-7 6v-6H5a4 4 0 01-4-4V9a4 4 0 014-4z" fill="#0e7c86" />
      <path d="M6 15q3.5-5 7 0t7 0t4.5-2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="26" cy="7" r="5" fill="#ff7a59" />
    </svg>
  );
}

/** `short` leaves the name to screen readers on a small laptop, where the links need the room. */
export function Logo({ short }: { short?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-base font-extrabold sm:gap-2 sm:text-lg tracking-tight">
      <Mark />
      <span translate="no" className={short ? 'lg:max-xl:sr-only' : undefined}>
        TalkBuddy<span className="text-primary">NTU</span>
      </span>
    </span>
  );
}
