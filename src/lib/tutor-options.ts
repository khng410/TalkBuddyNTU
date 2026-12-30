// shared with the browser, so nothing server-only here
import { EN, type T } from './lang';
export const LANGUAGES = ['English', 'Japanese', 'Chinese', 'Korean', 'French'];
const LANGUAGES_VI = ['Tiếng Anh', 'Tiếng Nhật', 'Tiếng Trung', 'Tiếng Hàn', 'Tiếng Pháp'];
/** A class keeps the English name; one a tutor typed is shown as typed. */
export const languageName = (language: string, t: T = EN) => t(language, LANGUAGES_VI[LANGUAGES.indexOf(language)] ?? language);
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const YEARS = ['1', '2', '3', '4', '5+', 'lecturer'];
export const tutorRules = (t: T) => [
  t('Be on time. If you cannot make a class, cancel it as early as you can.', 'Đúng giờ. Nếu không dạy được, hãy hủy lớp càng sớm càng tốt.'),
  t('Keep the class about practising the language.', 'Dành buổi học cho việc luyện ngoại ngữ.'),
  t('Be patient and respectful. No insults or harassment.', 'Kiên nhẫn và tôn trọng. Không xúc phạm hay quấy rối.'),
  t('Do not record, screenshot or share students’ video or chat.', 'Không ghi hình, chụp màn hình hay chia sẻ video, tin nhắn của sinh viên.'),
  t('Tick only the students who really took part.', 'Chỉ đánh dấu những sinh viên thật sự tham gia.'),
];
