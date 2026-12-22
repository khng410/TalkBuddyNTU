'use client';
import { useEffect, useState } from 'react';

/** Stops the sea's loops for anyone who would rather they held still; remembered on this device. */
export function StillButton() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    if (localStorage.getItem('still') === 'yes') queueMicrotask(() => setStill(true));
  }, []);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-still', still);
  }, [still]);
  return (
    <button
      type="button"
      data-slot="button"
      className="cursor-pointer underline"
      onClick={() => {
        localStorage.setItem('still', still ? 'no' : 'yes');
        setStill(!still);
      }}
    >
      {still ? 'Play motion' : 'Pause motion'}
    </button>
  );
}
