import { EN, type T } from './lang';

const MINUTE = 60_000;

export const ROOM_OPENS_BEFORE = 10 * MINUTE;
/** When the room opens: 10 minutes before the start. */
export const roomOpensAt = (startsAt: string) => Date.parse(startsAt) - ROOM_OPENS_BEFORE;

/** The class to go to now, from a list with the soonest first. */
export function nearestClass<T extends { starts_at: string; length_min: number; status: string }>(classes: T[], now: number): T | undefined {
  // one that never ran stays in the list for a while
  const next = classes.find((m) => now < Date.parse(m.starts_at) + m.length_min * MINUTE);
  if (next && now >= roomOpensAt(next.starts_at)) return next;
  // one that runs late, while no other room is open
  return classes.find((m) => m.status === 'live') ?? next;
}

export function startLabel(startsAt: string, now: number, t: T = EN): string {
  const min = Math.round((now - Date.parse(startsAt)) / MINUTE);
  if (min < 0) return t(`Starts in ${-min} min`, `Còn ${-min} phút nữa bắt đầu`);
  return min === 0 ? t('Starting now', 'Bắt đầu ngay bây giờ') : t(`Started ${min} min ago`, `Đã bắt đầu ${min} phút trước`);
}

/** How many of the booked people are in the room; a second tab or a reconnect counts once. */
export const countHere = (bookedIds: string[], hereIds: string[]) => {
  const here = new Set(hereIds);
  return bookedIds.filter((id) => here.has(id)).length;
};

/** Minute 15 to 30 of a class: when poor turnout may be judged. */
export const inTurnoutWindow = (minutesIn: number) => minutesIn >= 15 && minutesIn <= 30;

/** Under 70% of the booked students here, in that window: the tutor may cancel. cancel_meeting() in the database checks the 70% itself. */
export const poorTurnout = (here: number, booked: number, minutesIn: number) =>
  booked > 0 && inTurnoutWindow(minutesIn) && here < 0.7 * booked;

/** Information only: who may really cancel is decided by turnout() in cancel.ts. */
export const turnoutNote = (here: number, booked: number, minutesIn: number, t: T = EN) =>
  poorTurnout(here, booked, minutesIn)
    ? t('Fewer than 70% are here. You may be able to cancel for poor turnout on the class page.', 'Chưa đến 70% sinh viên có mặt. Bạn có thể hủy lớp vì vắng nhiều ở trang lớp học.')
    : null;

/** Until the planned end; nothing before the start. */
export function timeLeft(startsAt: string, lengthMin: number, now: number, t: T = EN): string | null {
  const start = Date.parse(startsAt);
  if (now < start) return null;
  const left = Math.ceil((start + lengthMin * MINUTE - now) / MINUTE);
  return left > 0 ? t(`${left} min left`, `Còn ${left} phút`) : t('Time is up', 'Đã hết giờ');
}

export function turnLength(turnAt: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(turnAt)) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
