import { BookOpen, Compass, PencilLine } from 'lucide-react';

/** The three boxes of a tutor's notes, the same in the room and in the logbook. */
export const noteKinds = [
  ['words', 'Useful words', BookOpen],
  ['mistakes', 'Common mistakes', PencilLine],
  ['practise', 'What to practise next', Compass],
] as const;
