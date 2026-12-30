import type { Lang, T } from './lang';

// The university is in one time zone, so every date is read and shown in it.
const zone = 'Asia/Ho_Chi_Minh';

/** Value of an <input type="datetime-local">, meant as Vietnam time. */
export const parseVN = (value: string) => new Date(`${value}:00+07:00`);

export const toInputVN = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 16);

/** "2026-12-14", the day it is in Vietnam. */
export const dayVN = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** "26 Mar 2027" or "26/03/2027", for a day written 2027-03-26. */
export const formatDay = (day: string, lang: Lang = 'en') => lang === 'vi' ? day.split('-').reverse().join('/') : new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', dateStyle: 'medium' }).format(new Date(day));

/** "28 Dec", or "28/12", for a day written 2026-12-28. */
export const dayMonth = (day: string, lang: Lang = 'en') => lang === 'vi' ? `${day.slice(8, 10)}/${day.slice(5, 7)}` : new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(day));

/** "2026-12-14 12:39:04", for files: spreadsheets sort and read it. */
export const stampVN = (date: Date | string) => new Date(date).toLocaleString('sv-SE', { timeZone: zone });

/** "09:02", for chat bubbles. */
export const clockVN = (date: Date | string) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, timeStyle: 'short' }).format(new Date(date));

/** "14 Dec 2026, 18:30" or "18:30, 14/12/2026". */
export const formatVN = (date: Date | string, lang: Lang = 'en') => lang === 'vi' ? `${clockVN(date)}, ${formatDay(dayVN(new Date(date)), lang)}` :
  new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));

/** How long a class really ran, from its start until it was ended: not the length it was booked for. */
export const ranMinutes = (startsAt: string, endedAt: string) => Math.max(0, Math.round((Date.parse(endedAt) - Date.parse(startsAt)) / 60_000));

/** "45 sec", "12 min", "1 h 5 min" */
export function duration(seconds: number, t: T) {
  if (seconds > 0 && seconds < 60) return t(`${seconds} sec`, `${seconds} giây`);
  const all = Math.round(seconds / 60);
  const [h, m] = [Math.floor(all / 60), all % 60];
  const min = t(`${m} min`, `${m} phút`);
  return h ? `${t(`${h} h`, `${h} giờ`)}${m ? ` ${min}` : ''}` : min;
}
