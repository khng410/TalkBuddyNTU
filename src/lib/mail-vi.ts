import { dateVi, inLang } from './messages-vi';

type Mail = { subject: string; body: string };
const APPEALS: Record<string, string> = { 'accepted: the warning is removed': 'được chấp nhận: cảnh cáo đã được gỡ', 'not accepted': 'không được chấp nhận' };
const FLAGS: Record<string, string> = {
  'you gave up your seat less than 6 hours before the start': 'bạn trả chỗ khi chỉ còn chưa đầy 6 giờ là đến giờ học',
  'you had a seat and did not come': 'bạn đã có chỗ nhưng không đến lớp',
};

/**
 * The database writes these mails in English (migrations 0016, 0025, 0039, 0041, 0045 and 0046). Each is known by its
 * subject and its whole body; topics and reasons are what people typed, so they stay as they are.
 */
const MAILS: [subject: RegExp, vi: string, body: RegExp, vi: (...parts: string[]) => string][] = [
  [/^Class cancelled: /, 'Lớp đã bị hủy: ', /^The class "(.*)" on (.+) \(Vietnam time\) was cancelled\.\nReason: (.*)$/s,
    (topic, at, why) => `Lớp "${topic}" lúc ${dateVi(at)} (giờ Việt Nam) đã bị hủy.\nLý do: ${inLang(why, 'vi')}`],
  [/^Integrity warning$/, 'Cảnh cáo vi phạm', /^You received an integrity warning\.\nReason: (.*)\nYou can appeal within 7 days: sign in to TalkBuddyNTU and open (\S+)$/s,
    (why, link) => `Bạn nhận một cảnh cáo vi phạm.\nLý do: ${why}\nBạn có thể khiếu nại trong vòng 7 ngày: đăng nhập TalkBuddyNTU và mở ${link}`],
  [/^Your appeal$/, 'Khiếu nại của bạn', /^Your appeal was (accepted: the warning is removed|not accepted)\.\nReason: (.*)$/s,
    (result, why) => `Khiếu nại của bạn ${APPEALS[result]}.\nLý do: ${why}`],
  [/^You are now a tutor$/, 'Bạn đã là trợ giảng', /^Your tutor application was approved\. You can now host classes: (\S+)$/,
    (link) => `Đơn đăng ký trợ giảng của bạn đã được duyệt. Giờ bạn có thể mở lớp: ${link}`],
  [/^Your tutor application$/, 'Đơn đăng ký trợ giảng của bạn', /^Your application was not approved\.\n\nReason: (.*)\n\nYou can fix your answers and apply again: (\S+)$/s,
    (why, link) => `Đơn của bạn chưa được duyệt.\n\nLý do: ${why}\n\nBạn có thể sửa câu trả lời và nộp lại: ${link}`],
  [/^Your class starts soon: /, 'Lớp của bạn sắp bắt đầu: ', /^Your class "(.*)" starts at (.+) \(Vietnam time\)\.\n\nEnter the room: (\S+)\n\nChange the time of these emails or turn them off in your settings: (\S+)$/s,
    (topic, at, room, settings) => `Lớp "${topic}" của bạn bắt đầu lúc ${dateVi(at)} (giờ Việt Nam).\n\nVào phòng học: ${room}\n\nĐổi giờ gửi hoặc tắt email nhắc lịch trong phần cài đặt: ${settings}`],
  [/^A student asks for you: /, 'Có sinh viên mời bạn dạy: ', /^A student would like you to host a class\.\n\nTopic: (.*)\nLanguage and level: (.*)\nTime: (.+) \(Vietnam time\)\n\nYou can host it until (.+): (\S+)\n\nIf you are not free, .*$/s,
    (topic, level, at, until, link) => `Một sinh viên muốn mời bạn dạy một lớp.\n\nChủ đề: ${topic}\nNgôn ngữ và trình độ: ${level}\nThời gian: ${dateVi(at)} (giờ Việt Nam)\n\nBạn có thể nhận lớp đến ${dateVi(until)}: ${link}\n\nNếu bận, bạn không cần làm gì. Trợ giảng khác có thể nhận lớp này.`],
  [/^You are booked: /, 'Bạn đã có chỗ: ', /^A tutor is hosting the class you asked for, and you have a seat\.\n\n(.*)\n(.+) \(Vietnam time\)\n(\S+)\n\nCannot come\? Give up your seat on that page before (.+)\. After that, .*$/s,
    (topic, at, link, until) => `Đã có trợ giảng nhận lớp bạn yêu cầu, và bạn đã có chỗ.\n\n${topic}\n${dateVi(at)} (giờ Việt Nam)\n${link}\n\nKhông đến được? Hãy trả chỗ ở trang đó trước ${dateVi(until)}. Sau đó, hoặc nếu vắng mặt, bạn sẽ bị gắn một cờ. Ba cờ trong một tháng sẽ đóng cửa hàng của bạn 30 ngày.`],
  [/^No seat for you: /, 'Bạn chưa có chỗ: ', /^A tutor is hosting the class you asked for on (.+) \(Vietnam time\), but you were not booked\. .*\n\nSee other classes and requests: (\S+)$/s,
    (at, link) => `Đã có trợ giảng nhận lớp bạn yêu cầu lúc ${dateVi(at)} (giờ Việt Nam), nhưng bạn chưa được đặt chỗ. Có thể bạn đã có lớp khác vào giờ đó, hoặc trợ giảng này không nhận bạn được.\n\nXem các lớp và yêu cầu khác: ${link}`],
  [/^You got a flag: /, 'Bạn bị gắn cờ: ', /^You got a flag for the class "(.*)" on (.+) \(Vietnam time\)\.\nReason: (.*)\n\nThree flags in a month .* at the bottom of (\S+)$/s,
    (topic, at, why, site) => `Bạn bị gắn một cờ ở lớp "${topic}" lúc ${dateVi(at)} (giờ Việt Nam).\nLý do: ${FLAGS[why] ?? why}\n\nBa cờ trong một tháng sẽ đóng cửa hàng của bạn 30 ngày. Nếu có nhầm lẫn, hãy viết cho chúng mình: địa chỉ ở cuối trang ${site}`],
  [/^Your flag is removed: /, 'Cờ của bạn đã được gỡ: ', /^The class you gave up your seat in was cancelled, so your flag for it is removed\.$/,
    () => 'Lớp mà bạn đã trả chỗ vừa bị hủy, nên cờ của bạn ở lớp đó được gỡ.'],
  [/^New time: /, 'Đổi giờ học: ', /^Your tutor moved this class\.\n\n(.*)\nNew time: (.+) \(Vietnam time\)\nBefore: (.+)\n(\S+)\n\nCannot come at the new time\? .*$/s,
    (topic, at, before, link) => `Trợ giảng đã đổi giờ lớp này.\n\n${topic}\nGiờ mới: ${dateVi(at)} (giờ Việt Nam)\nGiờ cũ: ${dateVi(before)}\n${link}\n\nKhông đến được vào giờ mới? Hãy trả chỗ ở trang đó để bạn khác đăng ký.`],
];

/** Vietnamese first, the English below it. A mail we do not know is sent as it was written. */
export function bothLanguages({ subject, body }: Mail): Mail {
  for (const [head, headVi, text, vi] of MAILS) {
    const found = head.test(subject) && text.exec(body);
    if (found) return { subject: subject.replace(head, () => headVi), body: `${vi(...found.slice(1))}\n\n---\nIn English:\n\n${body}` };
  }
  return { subject, body };
}
