import { currentUserId } from '@/lib/session';
import { tutorPhoto } from '@/lib/tutor';

/** A certificate photo, for its owner and admins only. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await currentUserId();
  if (!viewer) return new Response('Please sign in', { status: 401 });
  const { id } = await params;
  const photo = /^[0-9a-f-]{36}$/.test(id) ? await tutorPhoto(viewer, id) : null;
  if (!photo) return new Response('No photo', { status: 404 });
  return new Response(Buffer.from(photo, 'base64'), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
