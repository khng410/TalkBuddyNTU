'use client';
import { useEffect, useState } from 'react';

/** The time, every second; null on the first render, which the server cannot know. */
export function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
