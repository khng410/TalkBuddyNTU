import { publicShare } from '@/lib/shares';
import { pictureUrl, winPicture } from '@/lib/win-picture';

/** The picture of a shared win, for anyone with the link. Kept for 5 minutes, so hiding a name or deleting the link soon counts. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const share = await publicShare(id);
  if (!share) return new Response('No such win', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const { pathname, search, searchParams } = new URL(request.url);
  const shape = searchParams.get('shape') === 'wide' ? 'wide' : 'tall';
  // each picture is drawn and kept at one address only: made-up ones cost no drawing, and none can hold a name since switched off
  const right = pictureUrl(id, shape, share);
  if (pathname + search !== right) return new Response(null, { status: 307, headers: { Location: right, 'Cache-Control': 'no-store' } });
  return winPicture(share, shape);
}
