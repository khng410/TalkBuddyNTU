import { photoOf } from '@/lib/photo';
import { currentUserId } from '@/lib/session';

/** A person's photo, for signed-in people only. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUserId())) return new Response('Please sign in', { status: 401 });
  const { id } = await params;
  const photo = /^[0-9a-f-]{36}$/.test(id) ? await photoOf(id) : null;
  if (!photo?.in_use) return new Response('No photo', { status: 404 });
  return new Response(Buffer.from(photo.image, 'base64'), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}
