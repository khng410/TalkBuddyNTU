import { WebhookReceiver, type WebhookEvent } from 'livekit-server-sdk';
import { handleEvent } from '@/lib/attendance';

export async function POST(request: Request) {
  const body = await request.text();
  let event: WebhookEvent;
  try {
    const receiver = new WebhookReceiver(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!);
    event = await receiver.receive(body, request.headers.get('authorization') ?? undefined);
  } catch {
    return new Response('Bad signature', { status: 401 });
  }
  await handleEvent(event); // an error gives a 500, and LiveKit delivers the event again
  return new Response('ok');
}
