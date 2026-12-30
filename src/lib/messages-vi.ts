import { textIn, type Lang } from './lang';
import { languageName } from './tutor-options';

/**
 * What the site refuses, by the English text in the code and in the database ("meeting" already read as "class", see db.ts).
 * The code, the log and the tests keep the English. tests/messages-vi.test.ts fails when a text is missing here;
 * those only admins can meet are listed there, since the admin pages stay in English.
 */
const EXACT: Record<string, string> = {
  // signing in and accounts
  'Please sign in': 'Bạn hãy đăng nhập',
  'Sign in with your NTU Google account': 'Hãy đăng nhập bằng tài khoản Google NTU của bạn',
  'Use your @ntu.edu.vn email address': 'Hãy dùng địa chỉ email @ntu.edu.vn của bạn',
  'Use your @ntu.edu.vn Google account, or the personal one you linked in your settings': 'Hãy dùng tài khoản Google @ntu.edu.vn, hoặc tài khoản cá nhân bạn đã liên kết trong phần cài đặt',
  'Sign-in was cancelled': 'Bạn đã hủy đăng nhập',
  'Sign-in did not finish. Try again.': 'Đăng nhập chưa hoàn tất. Bạn thử lại nhé.',
  'Could not reach Google. Try again.': 'Không kết nối được với Google. Bạn thử lại nhé.',
  'This account is not linked to TalkBuddyNTU': 'Tài khoản này chưa được liên kết với TalkBuddyNTU',
  'Your NTU Google account has no name. Contact NTU IT.': 'Tài khoản Google NTU của bạn chưa có tên. Hãy liên hệ bộ phận CNTT của trường.',
  'Your account is deactivated': 'Tài khoản của bạn đã bị ngừng hoạt động',
  'This account is blocked or switched off': 'Tài khoản này đang bị khóa hoặc đã ngừng hoạt động',
  'This account cannot do this': 'Tài khoản này không thực hiện được việc này',
  'That account could not be linked': 'Không liên kết được tài khoản đó',
  'Could not be linked because this Google account is already linked to another NTU account': 'Không liên kết được vì tài khoản Google này đã liên kết với một tài khoản NTU khác',
  'A Google account of this kind is already linked': 'Đã có một tài khoản Google loại này được liên kết',
  'Linking was cancelled': 'Bạn đã hủy liên kết',
  'Sign in with your NTU account to remove this': 'Hãy đăng nhập bằng tài khoản NTU để gỡ liên kết này',
  'Could not remove the account. Try again.': 'Chưa gỡ được tài khoản. Bạn thử lại nhé.',
  'Choose 10, 30 or 60 minutes': 'Hãy chọn 10, 30 hoặc 60 phút',
  'Only an approved tutor can do this': 'Chỉ trợ giảng đã được duyệt mới làm được việc này',

  // making and changing a class
  'Enter a topic, language and level (up to 120 characters each)': 'Hãy nhập chủ đề, ngôn ngữ và trình độ (mỗi mục tối đa 120 ký tự)',
  'Choose a start time in the future': 'Hãy chọn giờ bắt đầu trong tương lai',
  'Keep the description to 1000 characters': 'Phần mô tả tối đa 1000 ký tự',
  'A class lasts 30 to 60 minutes': 'Một buổi học dài từ 30 đến 60 phút',
  'Offer 3 to 7 seats': 'Hãy mở từ 3 đến 7 chỗ',
  'Write at most 5 questions, one on each line': 'Viết tối đa 5 câu hỏi, mỗi dòng một câu',
  'Keep each question to 200 characters, one on each line': 'Mỗi câu hỏi tối đa 200 ký tự, mỗi dòng một câu',
  'This is not your class': 'Đây không phải lớp của bạn',
  'This class is over': 'Lớp học này đã kết thúc',
  'This class is closed': 'Lớp học này đã đóng',
  'This class does not exist': 'Không có lớp học này',
  'This class has already started or is closed': 'Lớp học này đã bắt đầu hoặc đã đóng',
  'The class has already started': 'Lớp học đã bắt đầu',
  'More students than that have already signed up': 'Số sinh viên đã đăng ký nhiều hơn số chỗ đó',
  'Offer a seat to everyone who is waiting': 'Hãy mở đủ chỗ cho tất cả các bạn đang chờ',
  'You already have a class at that time': 'Bạn đã có một lớp vào giờ đó',
  'Give a reason': 'Hãy ghi lý do',
  'At least 70% of the students arrived': 'Đã có ít nhất 70% sinh viên đến lớp',
  'Turnout is judged from minute 15': 'Chỉ xét số người có mặt từ phút thứ 15',
  'This can only be done in the first 30 minutes': 'Việc này chỉ làm được trong 30 phút đầu',
  'You can only flag a student who had booked by minute 15': 'Bạn chỉ gắn cờ được cho sinh viên đã đặt chỗ trước phút thứ 15',
  'You cannot flag this student, they did arrive in time': 'Không gắn cờ được cho sinh viên này vì bạn ấy đã đến đúng giờ',
  'The video server cannot be reached to check who is here. Try again.': 'Không kết nối được máy chủ video để xem ai đang có mặt. Bạn thử lại nhé.',

  // booking
  'This class is full': 'Lớp học này đã hết chỗ',
  'The class is full: someone else took the seat': 'Lớp đã hết chỗ: một bạn khác vừa lấy chỗ đó',
  'This is your own class': 'Đây là lớp của chính bạn',
  'Only students with priority booking can sign up for this class yet': 'Hiện chỉ sinh viên có quyền đặt chỗ sớm mới đăng ký được lớp này',
  'You are already holding a seat in another class. Confirm or release it first.': 'Bạn đang giữ chỗ ở một lớp khác. Hãy xác nhận hoặc bỏ chỗ đó trước.',
  'A class you asked for is at the same time, and you have a seat in it. Give up that seat first.': 'Một lớp bạn đã yêu cầu diễn ra cùng giờ và bạn đang có chỗ. Hãy trả chỗ đó trước.',
  'You have no seat held for this class': 'Bạn không giữ chỗ nào ở lớp này',
  'Your 10 minutes ran out. Book again.': 'Đã hết 10 phút giữ chỗ. Bạn hãy đặt lại.',
  'You were removed from this class': 'Bạn đã bị đưa ra khỏi lớp này',
  "You cannot join this tutor's classes": 'Bạn không tham gia được lớp của trợ giảng này',
  'That student is not in this class': 'Sinh viên đó không có trong lớp này',
  'That student was not removed from this class': 'Sinh viên đó chưa bị đưa ra khỏi lớp này',
  'Unblock this student first, on the Tutoring page': 'Hãy bỏ chặn sinh viên này trước, ở trang Trợ giảng',
  'You can only block students from your classes': 'Bạn chỉ chặn được sinh viên trong các lớp của mình',

  // class requests
  'This request is gone': 'Yêu cầu này không còn nữa',
  'This request is full': 'Yêu cầu này đã đủ người',
  'A tutor has already taken this request': 'Đã có trợ giảng nhận yêu cầu này',
  'It is too late to join this request': 'Đã quá muộn để tham gia yêu cầu này',
  'It is too late to host this request: the class starts in less than 12 hours': 'Đã quá muộn để nhận yêu cầu này: lớp sẽ bắt đầu trong chưa đầy 12 giờ',
  'Choose a tutor from the list, or any tutor': 'Hãy chọn một trợ giảng trong danh sách, hoặc bất kỳ trợ giảng nào',
  'Choose a time at least 24 hours from now, so a tutor can plan': 'Hãy chọn giờ cách hiện tại ít nhất 24 giờ để trợ giảng kịp sắp xếp',
  'Choose a time in the next 30 days': 'Hãy chọn giờ trong 30 ngày tới',
  'You already have 2 open requests. Leave one to ask for another.': 'Bạn đang có 2 yêu cầu chờ. Hãy rời một yêu cầu để tạo yêu cầu khác.',
  'You are already in a request for that time': 'Bạn đã có một yêu cầu vào giờ đó',
  'You can ask for a tutor by name 3 times a day. Choose “Any tutor” for now.': 'Mỗi ngày bạn được mời đích danh trợ giảng 3 lần. Hiện hãy chọn “Trợ giảng nào cũng được”.',
  'You cannot ask for this tutor. Choose another, or any tutor.': 'Bạn không mời được trợ giảng này. Hãy chọn người khác, hoặc bất kỳ trợ giảng nào.',

  // the room and the notes
  'The room opens 10 minutes before the start': 'Phòng học mở 10 phút trước khi lớp bắt đầu',
  'The room is not open yet': 'Phòng học chưa mở',
  'Your tutor approval was removed': 'Bạn không còn là trợ giảng được duyệt',
  'You are not signed up for this class': 'Bạn chưa đăng ký lớp này',
  'You are not in this class': 'Bạn không có trong lớp này',
  'The tutor has locked this room': 'Trợ giảng đã khóa phòng học',
  'This class has not started yet. If you cannot teach it, cancel it on the class page.': 'Lớp học chưa bắt đầu. Nếu không dạy được, bạn hãy hủy lớp ở trang lớp học.',
  'No student is in the room yet': 'Chưa có sinh viên nào trong phòng',
  'It is not your turn now': 'Bây giờ chưa đến lượt bạn',
  'Type a question of 1 to 200 characters': 'Hãy nhập câu hỏi từ 1 đến 200 ký tự',
  'Ready cards are in English only. Type your own question.': 'Thẻ có sẵn chỉ có tiếng Anh. Bạn hãy tự nhập câu hỏi.',
  'A message can have up to 500 characters': 'Mỗi tin nhắn tối đa 500 ký tự',
  'These notes were changed on another page. Copy what you typed, then reload.': 'Ghi chú này đã được sửa ở một trang khác. Hãy sao chép phần bạn vừa viết rồi tải lại trang.',
  'The memo is available after the class': 'Bạn xem được sổ tay sau khi lớp kết thúc',
  'Only those who took part can read this memo': 'Chỉ những người đã tham gia mới xem được sổ tay này',

  // after a class
  'The class has not ended yet': 'Lớp học chưa kết thúc',
  'This class did not count, so there are no points to give': 'Buổi học này không được tính nên không có điểm để cộng',
  'You can rate after the class has ended': 'Bạn đánh giá được sau khi lớp kết thúc',
  'Only students who attended can rate': 'Chỉ sinh viên đã tham gia mới đánh giá được',
  'Choose 1 to 5 stars': 'Hãy chọn từ 1 đến 5 sao',
  'You already rated this class': 'Bạn đã đánh giá lớp này rồi',
  'Only the tutor and admins see ratings': 'Chỉ trợ giảng và quản trị viên xem được đánh giá',
  'The word reef is for classes you came to as a student': 'Rạn từ vựng chỉ dành cho những buổi bạn tham gia với vai trò sinh viên',
  'Your tutor changed this line. Stop here and start again to get the new one.': 'Trợ giảng vừa sửa dòng này. Hãy dừng ở đây và bắt đầu lại để lấy dòng mới.',
  'Your first letter comes after your first class': 'Lá thư đầu tiên sẽ đến sau buổi học đầu tiên của bạn',

  // reports, warnings and appeals
  'A report needs evidence: a file or a chat message': 'Báo cáo cần có bằng chứng: một tệp hoặc một tin nhắn',
  'Attach up to 3 files': 'Đính kèm tối đa 3 tệp',
  'That upload is not yours': 'Tệp tải lên đó không phải của bạn',
  'An upload did not arrive. Try again.': 'Có một tệp chưa tải lên được. Bạn thử lại nhé.',
  'Evidence must be an image or PDF of up to 5 MB': 'Bằng chứng phải là ảnh hoặc PDF, tối đa 5 MB',
  'Both of you must be from that class': 'Cả hai người đều phải thuộc lớp đó',
  'The chat messages must be from that class': 'Tin nhắn phải thuộc lớp đó',
  'You already reported this person for this class': 'Bạn đã báo cáo người này ở lớp này rồi',
  'You cannot report yourself': 'Bạn không thể tự báo cáo mình',
  'Say why you are appealing': 'Hãy nói lý do bạn khiếu nại',
  'The 7 days for an appeal are over': 'Đã hết thời hạn 7 ngày để khiếu nại',
  'This is not your warning': 'Đây không phải cảnh cáo của bạn',
  'This warning was already removed': 'Cảnh cáo này đã được gỡ',
  'You already appealed this warning': 'Bạn đã khiếu nại cảnh cáo này rồi',

  // applying to be a tutor
  'Write your major or faculty, up to 120 characters': 'Hãy ghi ngành hoặc khoa của bạn, tối đa 120 ký tự',
  'Choose your year, or lecturer': 'Hãy chọn năm học, hoặc giảng viên',
  'Choose at least one language. For “Other”, write its name (up to 40 characters)': 'Hãy chọn ít nhất một ngôn ngữ. Với “Khác”, hãy ghi tên ngôn ngữ (tối đa 40 ký tự)',
  'Keep the certificate and score under 200 characters': 'Chứng chỉ và điểm số cần dưới 200 ký tự',
  'Say why you want to tutor, in up to 1,000 characters': 'Hãy nói vì sao bạn muốn làm trợ giảng, tối đa 1.000 ký tự',
  'Agree to the tutor rules to apply': 'Bạn cần đồng ý với quy định dành cho trợ giảng để nộp đơn',
  'You have already applied or are already a tutor': 'Bạn đã nộp đơn hoặc đã là trợ giảng',

  // photos, the shop, the wheel and the challenge
  'Choose a photo first': 'Bạn hãy chọn ảnh trước',
  'Upload a photo first': 'Bạn hãy tải ảnh lên trước',
  'The photo is too big: use one under 3 MB': 'Ảnh quá lớn: hãy dùng ảnh dưới 3 MB',
  'That file is not a photo we can use: try a JPG, PNG or WebP': 'Không dùng được tệp này: hãy thử ảnh JPG, PNG hoặc WebP',
  'You do not own this item': 'Bạn chưa có vật phẩm này',
  'You already have this item': 'Bạn đã có vật phẩm này rồi',
  'This item is no longer for sale': 'Vật phẩm này không còn được bán',
  'This item is not for sale': 'Vật phẩm này không được bán',
  'This item is not in the lucky shop': 'Vật phẩm này không có trong cửa hàng may mắn',
  'You do not have enough points': 'Bạn chưa đủ điểm',
  'You do not have enough lucky points': 'Bạn chưa đủ điểm may mắn',
  'This shop is closed to you for now': 'Cửa hàng này đang tạm đóng với bạn',
  'The tutor shop is for approved tutors': 'Cửa hàng trợ giảng chỉ dành cho trợ giảng đã được duyệt',
  'The tutor wheel is for approved tutors': 'Vòng quay trợ giảng chỉ dành cho trợ giảng đã được duyệt',
  'Choose a wheel': 'Hãy chọn một vòng quay',
  'Reload the page and spin again': 'Hãy tải lại trang rồi quay lại lần nữa',
  'The wheel is switched off': 'Vòng quay đang tắt',
  'The wheel has no prize for this roll, nothing was taken': 'Lượt quay này không có phần thưởng nên bạn không bị trừ điểm',
  'That is not today’s challenge': 'Đó không phải thử thách của hôm nay',
  'Book a class first': 'Bạn hãy đặt một lớp trước',
  'That win was not found': 'Không tìm thấy phần thưởng đó',
  'Only a big win of your own can be shared': 'Bạn chỉ chia sẻ được phần thưởng lớn của chính mình',
  'That link was just deleted. Try again.': 'Liên kết đó vừa bị xóa. Bạn thử lại nhé.',
  'That link no longer exists': 'Liên kết đó không còn nữa',

  // written by the site itself, as the reason of a cancelled class
  'The tutor did not arrive within 15 minutes': 'Trợ giảng không đến trong 15 phút đầu',
  'The tutor is no longer available': 'Trợ giảng không còn dạy được nữa',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "30 Dec 2026, 18:30", as the code and the database write it, becomes "18:30, 30/12/2026". */
export const dateVi = (text: string) =>
  text.replace(/^(\d{1,2}) ([A-Z][a-z]{2})[a-z]* (\d{4}),? (\d\d:\d\d)$/, (all, day: string, month: string, year: string, time: string) =>
    MONTHS.includes(month) ? `${time}, ${day.padStart(2, '0')}/${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}/${year}` : all);

const PATTERNS: [RegExp, (...parts: string[]) => string][] = [
  [/^Your account is blocked until (.+)$/, (date) => `Tài khoản của bạn bị khóa đến ${dateVi(date)}`],
  [/^Tick “(.+)” to include it, or clear what you chose there$/, (l) => `Hãy đánh dấu “${l === 'Other' ? 'Khác' : languageName(l, textIn('vi'))}” để thêm ngôn ngữ này, hoặc bỏ phần bạn đã chọn ở đó`],
  [/^Choose your level in (.+)$/, (l) => `Hãy chọn trình độ ${languageName(l, textIn('vi')).replace(/^Tiếng/, 'tiếng')} của bạn`],
];

/** The same message for this reader. One we do not know, such as a reason somebody typed, stays as it is. */
export function inLang(message: string, lang: Lang): string {
  if (lang === 'en') return message;
  if (Object.hasOwn(EXACT, message)) return EXACT[message];
  for (const [pattern, vi] of PATTERNS) {
    const found = pattern.exec(message);
    if (found) return vi(...found.slice(1));
  }
  return message;
}
