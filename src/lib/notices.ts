import { EN, type T } from './lang';
import type { RoomState } from './room';

/** What is worth telling the person about, between one look at the room and the next. */
export function noticesFor(before: RoomState, after: RoomState, t: T = EN): string[] {
  if (before.host && after.host) {
    const up = new Set(before.students.filter((s) => s.handRaisedAt).map((s) => s.id));
    const told = after.students.filter((s) => s.handRaisedAt && !up.has(s.id)).map((s) => t(`${s.name} raised a hand.`, `${s.name} giơ tay.`));
    if (after.sign && (after.sign !== before.sign || after.speakerId !== before.speakerId)) {
      told.push(after.sign === 'help' ? t(`${after.speaker} would like help.`, `${after.speaker} cần giúp đỡ.`) : t(`${after.speaker} passed this time.`, `${after.speaker} xin nhường lượt.`));
    }
    return told;
  }
  if (before.host || after.host) return [];
  const notices: string[] = [];
  if (after.yourTurn && !before.yourTurn) notices.push(t('Your turn to speak!', 'Đến lượt bạn nói!'));
  if (before.micAllowed !== after.micAllowed) {
    notices.push(after.micAllowed ? t('You can use your microphone again.', 'Bạn dùng lại được micro rồi.') : t('The tutor turned your microphone off.', 'Trợ giảng đã tắt micro của bạn.'));
  }
  if (before.camBlocked !== after.camBlocked) {
    notices.push(after.camBlocked ? t('The tutor turned your camera off.', 'Trợ giảng đã tắt camera của bạn.') : t('You can use your camera again.', 'Bạn dùng lại được camera rồi.'));
  }
  return notices;
}
