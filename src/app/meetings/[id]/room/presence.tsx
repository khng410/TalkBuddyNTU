'use client';
import { createContext, useContext, useState } from 'react';

const Here = createContext<{ ids: string[]; set: (ids: string[]) => void }>({ ids: [], set: () => {} });

/** Who the video room has in it now: written from inside the room, read by the tutor's bar. */
export function PresenceProvider({ children }: { children: React.ReactNode }) {
  const [ids, set] = useState<string[]>([]);
  return <Here.Provider value={{ ids, set }}>{children}</Here.Provider>;
}
export const usePresence = () => useContext(Here).ids;
export const useSetPresence = () => useContext(Here).set;
