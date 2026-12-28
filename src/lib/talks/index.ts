import 'server-only';
import { B1 } from './b1';

export type TalkQuestion = { question: string; starters: [string, string]; sample: string };
export type Talk = { questions: TalkQuestion[]; phrases: [string, string] };
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type TopicId = 'technology' | 'business' | 'travel' | 'education' | 'job-interview' | 'social-media' | 'history' | 'video-games';
export type Topic = { id: TopicId; label: string };

/** What one can talk about with Gió. */
export const TOPICS: Topic[] = [
  { id: 'technology', label: 'Technology' },
  { id: 'business', label: 'Business' },
  { id: 'travel', label: 'Travel' },
  { id: 'education', label: 'Education' },
  { id: 'job-interview', label: 'Job interview' },
  { id: 'social-media', label: 'Social media' },
  { id: 'history', label: 'History' },
  { id: 'video-games', label: 'Video games' },
];

/** Everything written so far, read by the owner or not. */
export const TALKS: Partial<Record<Level, Record<TopicId, Talk>>> = { B1 };

/** The levels students see. Learners copy the sample answers, so a level goes in only once the owner or a tutor has read it. */
export const LEVELS: Level[] = ['B1'];

/** The talk a link asks for, or null when there is none: what comes from the address can be anything. */
export function findTalk(topic: unknown, level: unknown): Talk | null {
  const known = TOPICS.find((t) => t.id === topic);
  const open = LEVELS.find((l) => l === level);
  return (known && open && TALKS[open]?.[known.id]) ?? null;
}
