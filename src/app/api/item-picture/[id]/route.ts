import { pictureOf } from '@/lib/photo';
import { currentUserId } from '@/lib/session';

/** An uploaded shop item picture, for signed-in people only. It never changes: a new upload gets a new id. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUserId())) return new Response('Please sign in', { status: 401 });
  const { id } = await params;
  const image = /^[0-9a-f-]{36}$/.test(id) ? await pictureOf(id) : undefined;
  if (!image) return new Response('No picture', { status: 404 });
  return new Response(Buffer.from(image, 'base64'), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
}
