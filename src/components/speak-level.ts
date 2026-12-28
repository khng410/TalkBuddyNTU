'use client';
import { useSyncExternalStore } from 'react';

const KEY = 'speak-level';
/** The speaking level chosen last time, on this device; the server, which cannot know it, draws B1. */
export const useSavedLevel = () => useSyncExternalStore(() => () => {}, () => localStorage.getItem(KEY) ?? 'B1', () => 'B1');
export const saveLevel = (level: string) => localStorage.setItem(KEY, level);
