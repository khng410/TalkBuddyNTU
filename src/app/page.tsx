import { redirect } from 'next/navigation';
import { Home, type Coming } from '@/components/home';
import { listOpenMeetings, seatsTaken } from '@/lib/meetings';
import { currentUserId } from '@/lib/session';

/** The next three classes that still have a seat, with only what a visitor may see: no title, tutor, student or link. */
async function coming(): Promise<Coming[]> {
  try {
    const soon = (await listOpenMeetings()).filter((m) => m.status === 'scheduled' && Date.parse(m.starts_at) > Date.now()).slice(0, 8);
    const taken = await Promise.all(soon.map((m) => seatsTaken(m.id)));
    return soon
      .map((m, i) => ({ language: m.language, level: m.level, startsAt: m.starts_at, minutes: m.length_min, left: m.seats - taken[i], seats: m.seats }))
      .filter((c) => c.left > 0)
      .slice(0, 3);
  } catch {
    return []; // the home page must still open if the list cannot be read
  }
}

export default async function Start() {
  if (await currentUserId()) redirect('/meetings');
  return <Home classes={await coming()} />;
}
