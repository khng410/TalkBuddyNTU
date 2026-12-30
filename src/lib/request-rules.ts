// shared with the browser, so nothing server-only here. The database (0041) holds the same numbers.
import { count } from './count';
import { EN, type T } from './lang';

/** Hosting and joining close this long before the start. */
export const HOST_HOURS = 12;
/** A seat from a request can be given up without a flag until this long before the start. */
export const FREE_HOURS = 6;
export const MOST_PEOPLE = 7;

export const hoursBefore = (at: string, hours: number) => new Date(Date.parse(at) - hours * 3_600_000);

/** "2 people. 1 more makes a class." */
export function shoalWords(people: number, t: T = EN) {
  const now = t(people === 1 ? '1 person' : `${people} people`, `${people} bạn`);
  if (people >= MOST_PEOPLE) return t(`${now}. This request is full.`, `${now}. Yêu cầu này đã đủ người.`);
  return people >= 3
    ? t(`${now}. Enough for a class.`, `${now}. Đủ để mở lớp.`)
    : t(`${now}. ${3 - people} more ${3 - people === 1 ? 'makes' : 'make'} a class.`, `${now}. Thêm ${3 - people} bạn nữa là đủ mở lớp.`);
}

export const joinWarning = (t: T) => t(`If a tutor hosts this, you are booked at once. You can give up the seat for free until ${count(FREE_HOURS, 'hour')} before the start. After that, or if you do not come, you get a flag.`,
  `Nếu có trợ giảng nhận lớp này, bạn được đặt chỗ ngay. Bạn có thể trả chỗ miễn phí chậm nhất ${FREE_HOURS} tiếng trước khi lớp bắt đầu. Sau đó, hoặc nếu vắng mặt, bạn sẽ bị gắn một cờ.`);
