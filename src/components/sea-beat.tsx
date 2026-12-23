'use client';
import { useEffect, useRef } from 'react';
import { useBeat } from './beat';

/** Makes the scene it stands in move with the music. */
export function SeaBeat() {
  const here = useRef<HTMLSpanElement>(null);
  const scene = useRef<HTMLElement | null>(null);
  useEffect(() => void (scene.current = here.current!.parentElement), []);
  useBeat(scene);
  return <span ref={here} hidden />;
}
