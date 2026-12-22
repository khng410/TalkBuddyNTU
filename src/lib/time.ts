// The university is in one time zone, so every date is read and shown in it.
const zone = 'Asia/Ho_Chi_Minh';

/** Value of an <input type="datetime-local">, meant as Vietnam time. */
export const parseVN = (value: string) => new Date(`${value}:00+07:00`);

export const toInputVN = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 16);

/** "2026-12-14", the day it is in Vietnam. */
export const dayVN = (date: Date) => new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** "26 Mar 2027", for a day written 2027-03-26. */
export const formatDay = (day: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', dateStyle: 'medium' }).format(new Date(day));

/** "2026-12-14 12:39:04", for files: spreadsheets sort and read it. */
export const stampVN = (date: Date | string) => new Date(date).toLocaleString('sv-SE', { timeZone: zone });

/** "09:02", for chat bubbles. */
export const clockVN = (date: Date | string) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, timeStyle: 'short' }).format(new Date(date));

export const formatVN = (date: Date | string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));

/** How long a class really ran, from its start until it was ended: not the length it was booked for. */
export const ranMinutes = (startsAt: string, endedAt: string) => Math.max(0, Math.round((Date.parse(endedAt) - Date.parse(startsAt)) / 60_000));
