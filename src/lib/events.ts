import 'server-only';
import { log } from './audit';
import { loadProfile } from './auth';
import { db } from './db';
import { AppError } from './errors';
import { dayVN } from './time';

export type SiteEvent = { id: string; title: string; body: string; starts_on: string; ends_on: string };
export type EventInput = { title: string; body: string; startsOn: string; endsOn: string };

async function read(from?: string) {
  let query = db().from('events').select('*').order('starts_on').order('created_at');
  if (from) query = query.gte('ends_on', from);
  const { data, error } = await query;
  if (error) throw error;
  return data as SiteEvent[];
}
/** Those on now or still to come, soonest first. */
export const comingEvents = () => read(dayVN(new Date()));
export const allEvents = () => read();

async function mustBeOwner(actorId: string) {
  const actor = await loadProfile(actorId);
  if (actor.adminLevel !== 'owner' || !actor.isActive) throw new AppError('Only an owner can do this');
}

/** A real day written 2027-03-26: "2027-02-30" is not one. */
const isDay = (value: string) => /^\d{4}-\d\d-\d\d$/.test(value) && new Date(`${value}T00:00:00Z`).toJSON()?.startsWith(value) === true;

/** Adds an event, or changes the one with `id`. */
export async function saveEvent(actorId: string, input: EventInput, id?: string) {
  await mustBeOwner(actorId);
  // a form sends line breaks as two characters, the box counts one
  const row = { title: input.title.trim(), body: input.body.replaceAll('\r\n', '\n').trim(), starts_on: input.startsOn, ends_on: input.endsOn };
  if (!row.title || row.title.length > 120) throw new AppError('Give a title of up to 120 characters');
  if (!row.body || row.body.length > 2000) throw new AppError('Give a text of up to 2000 characters');
  if (!isDay(row.starts_on) || !isDay(row.ends_on)) throw new AppError('Choose the first and last day');
  if (row.ends_on < row.starts_on) throw new AppError('The last day cannot be before the first day');
  const table = db().from('events');
  const { data, error } = await (id ? table.update(row).eq('id', id) : table.insert(row)).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError('That event is gone');
  await log({ actorId, action: id ? 'event.change' : 'event.add', subjectId: data.id, new: row, ownerOnly: true });
}

export async function deleteEvent(actorId: string, id: string) {
  await mustBeOwner(actorId);
  const { data, error } = await db().from('events').delete().eq('id', id).select().maybeSingle();
  if (error) throw error;
  if (data) await log({ actorId, action: 'event.delete', subjectId: id, old: data, ownerOnly: true });
}
