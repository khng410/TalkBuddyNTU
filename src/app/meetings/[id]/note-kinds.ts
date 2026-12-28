import { BookOpen, Compass, PencilLine } from 'lucide-react';

/** The three boxes of a tutor's notes, the same in the room and in the logbook, each with an example of what practice cards can read. */
export const noteKinds = [
  ['words', 'Useful words', BookOpen, 'One on each line: boarding pass = thẻ lên máy bay'],
  ['mistakes', 'Common mistakes', PencilLine, 'One on each line: I go yesterday -> I went yesterday'],
  ['practise', 'What to practise next', Compass, 'Past tenses, asking questions'],
] as const;

/** Said wherever a tutor writes notes. */
export const noNames = 'Please leave out students’ names: these notes can go to an AI that writes students’ weekly letters.';
