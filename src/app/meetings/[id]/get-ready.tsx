import { getT } from '@/lib/lang-server';
import { Section } from '@/components/section';
import { prepFor } from '@/lib/cards';
import type { Meeting } from '@/lib/meetings';
import { studentNote } from '@/lib/memo';
import { MyNotes } from './room/notes';

/** Before the class: the questions, and for a student a private place to write ideas. */
export async function GetReady({ meeting, userId }: { meeting: Meeting; userId: string }) {
  const t = await getT();
  const hosting = meeting.tutor_id === userId;
  const cards = prepFor(meeting);
  const own = meeting.questions.length > 0;
  const how = meeting.status === 'scheduled' ? t(' Write your own under “Edit this class”.', ' Bạn có thể tự viết ở mục “Sửa lớp học”.') : '';
  return (
    <Section title={t('Get ready', 'Chuẩn bị')}>
      <p className="text-muted-foreground max-w-prose">
        {hosting
          ? own
            ? t('Your students see these questions before the class.', 'Sinh viên của bạn thấy các câu hỏi này trước buổi học.')
            : cards.length > 0
              ? t(`Your students see these ready questions.${how}`, `Sinh viên của bạn thấy các câu hỏi có sẵn này.${how}`)
              : t(`Your students have no questions to prepare yet.${how}`, `Sinh viên của bạn chưa có câu hỏi nào để chuẩn bị.${how}`)
          : cards.length > 0
            ? t('You may be asked these in class. Try saying your answers aloud.', 'Bạn có thể được hỏi những câu này trong lớp. Hãy thử nói to câu trả lời.')
            : t('Your tutor has not added questions. Think about the topic, and note some words you want to use.', 'Trợ giảng chưa thêm câu hỏi. Hãy nghĩ về chủ đề và ghi lại vài từ bạn muốn dùng.')}
      </p>
      {cards.length > 0 && (
        <ul className="m-0 grid max-w-prose list-none gap-4 p-0">
          {cards.map((c) => (
            <li key={c.question} lang={own ? undefined : 'en'}>
              <p className="m-0 font-bold wrap-anywhere">{c.question}</p>
              {c.starters.length > 0 && <p className="text-muted-foreground m-0 mt-0.5 flex flex-wrap gap-x-4 text-sm">{c.starters.map((s) => <span key={s}>“{s}”</span>)}</p>}
            </li>
          ))}
        </ul>
      )}
      {!hosting && (
        <div className="mt-6">
          <h3 className="mb-2">{t('My notes', 'Ghi chú của tôi')}</h3>
          {/* the box brings a little room for its ring; here it lines up with the text above */}
          <div className="-mx-1"><MyNotes meetingId={meeting.id} first={await studentNote(userId, meeting.id)} rows={5} hint={t('Only you can read this. You see it in the room too, and after the class if you came.', 'Chỉ bạn đọc được. Bạn cũng thấy ghi chú này trong phòng, và sau buổi học nếu bạn có tham gia.')} /></div>
        </div>
      )}
    </Section>
  );
}
