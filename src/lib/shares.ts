import 'server-only';
import sharp from 'sharp';
import { db } from './db';
import { AppError } from './errors';
import { parseLook } from './look';
import { photoOf, pictureOf } from './photo';
import type { Rarity } from './rarity';
import { looksFor, type Look } from './shop';

export type Win = 'wheel' | 'challenge' | 'streak';
export type Share = { id: string; showName: boolean; showAvatar: boolean };
type Item = { name: string; look: string; type: string; rarity: Rarity };

/** What anyone with the link may know. `pics` and `look.photo` hold the pictures themselves: their own addresses are for signed-in people. */
export type PublicShare = { win: Win; item: Item; name?: string; look?: Look; pics: Record<string, string> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WINS: Record<string, Win> = { 'wheel.spin': 'wheel', 'gift.challenge': 'challenge', 'gift.streak': 'streak' };
const BIG = ['epic', 'legendary', 'mythic'];

const FIELDS = 'id, show_name, show_avatar';
const shape = (r: { id: string; show_name: boolean; show_avatar: boolean }): Share => ({ id: r.id, showName: r.show_name, showAvatar: r.show_avatar });

/** The link for a big win, made the first time it is asked for. The win is looked up in the log, never taken from the browser. */
export async function shareWin(userId: string, itemId: string): Promise<Share> {
  if (!UUID.test(itemId)) throw new AppError('That win was not found');
  const had = () => db().from('shares').select(FIELDS).eq('user_id', userId).eq('item_id', itemId).maybeSingle();
  const old = await had();
  if (old.error) throw old.error;
  if (old.data) return shape(old.data);

  const { data, error } = await db().from('audit').select('action, new').eq('actor_id', userId).in('action', Object.keys(WINS)).eq('new->>item', itemId);
  if (error) throw error;
  const won = data.find((r) => r.action !== 'wheel.spin' || (!r.new.duplicate && BIG.includes(r.new.rarity)));
  if (!won) throw new AppError('Only a big win of your own can be shared');
  // two taps at once: the second finds the row of the first
  const made = await db().from('shares').upsert({ user_id: userId, item_id: itemId, win: WINS[won.action] }, { onConflict: 'user_id,item_id', ignoreDuplicates: true });
  if (made.error) throw made.error;
  const now = await had();
  if (now.error) throw now.error;
  if (!now.data) throw new AppError('That link was just deleted. Try again.');
  return shape(now.data);
}

export async function setShare(userId: string, id: string, show: { name: boolean; avatar: boolean }) {
  if (!UUID.test(id)) throw new AppError('That link no longer exists');
  const { data, error } = await db().from('shares').update({ show_name: show.name === true, show_avatar: show.avatar === true }).eq('id', id).eq('user_id', userId).select('id');
  if (error) throw error;
  if (!data.length) throw new AppError('That link no longer exists');
}

export async function deleteShare(userId: string, id: string) {
  if (!UUID.test(id)) return;
  const { error } = await db().from('shares').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;
}

/** A person's own links, newest first. */
export async function sharesOf(userId: string): Promise<(Share & { item: string })[]> {
  const { data, error } = await db().from('shares').select(`${FIELDS}, items!inner(name)`).eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as { id: string; show_name: boolean; show_avatar: boolean; items: { name: string } }[]).map((r) => ({ ...shape(r), item: r.items.name }));
}

const png = async (webp: string) => `data:image/png;base64,${(await sharp(Buffer.from(webp, 'base64')).png().toBuffer()).toString('base64')}`;

/** Everything the public page and picture may show; null when there is no such link. */
export async function publicShare(id: string): Promise<PublicShare | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await db().from('shares')
    .select('win, show_name, show_avatar, user_id, items!inner(name, look, type, rarity), profiles!inner(full_name, is_active, blocked_until)').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as {
    win: Win; show_name: boolean; show_avatar: boolean; user_id: string; items: Item;
    profiles: { full_name: string; is_active: boolean; blocked_until: string | null };
  };
  const who = row.profiles;
  const usable = who.is_active && !(who.blocked_until && Date.parse(who.blocked_until) > Date.now());

  let look: Look | undefined;
  if (row.show_avatar && usable) {
    const { avatar, frame, hat, photo } = (await looksFor([row.user_id]))[row.user_id] ?? {};
    const own = photo ? await photoOf(row.user_id) : null;
    look = { avatar, frame, hat, photo: own?.in_use ? await png(own.image) : undefined };
  }
  const ids = [row.items.look, look?.avatar, look?.hat].flatMap((l) => (l && parseLook(l)?.pic) || []);
  const pics: Record<string, string> = {};
  await Promise.all(ids.map(async (pic) => {
    const image = await pictureOf(pic);
    if (image) pics[pic] = await png(image);
  }));
  return { win: row.win, item: row.items, name: row.show_name && usable && who.full_name ? who.full_name : undefined, look, pics };
}
