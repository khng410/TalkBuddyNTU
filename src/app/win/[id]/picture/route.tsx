import { publicShare } from '@/lib/shares';
import { winPicture } from '@/lib/win-picture';

/** The picture of a shared win, for anyone with the link. Kept for 5 minutes, so hiding a name or deleting the link soon counts. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const share = await publicShare((await params).id);
  if (!share) return new Response('No such win', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return winPicture(share, new URL(request.url).searchParams.get('shape') === 'wide' ? 'wide' : 'tall');
}
