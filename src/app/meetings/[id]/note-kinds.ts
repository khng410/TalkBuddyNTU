import { BookOpen, Compass, PencilLine } from 'lucide-react';

import type { T } from '@/lib/lang';

/** The three boxes of a tutor's notes, the same in the room and in the logbook, each with an example of what practice cards can read. */
export const noteKinds = (t: T) => [
  ['words', t('Useful words', 'Từ hữu ích'), BookOpen, t('One on each line: boarding pass = thẻ lên máy bay', 'Mỗi dòng một từ: boarding pass = thẻ lên máy bay')],
  ['mistakes', t('Common mistakes', 'Lỗi thường gặp'), PencilLine, t('One on each line: I go yesterday -> I went yesterday', 'Mỗi dòng một lỗi: I go yesterday -> I went yesterday')],
  ['practise', t('What to practise next', 'Nên luyện gì tiếp'), Compass, t('Past tenses, asking questions', 'Thì quá khứ, cách đặt câu hỏi')],
] as const;

/** Said wherever a tutor writes notes. */
export const noNames = (t: T) => t('Please leave out students’ names: these notes can go to an AI that writes students’ weekly letters.', 'Vui lòng không ghi tên sinh viên: ghi chú này có thể được gửi cho AI viết thư hằng tuần.');
