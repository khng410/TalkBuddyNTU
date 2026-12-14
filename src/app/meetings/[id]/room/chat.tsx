'use client';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { useEffect, useState, useTransition } from 'react';
import { chat, say } from './actions';

type Message = { id: number; name: string; text: string };

/** Class chat goes through our server, so it can be kept for the memo. */
export function Chat({ meetingId }: { meetingId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  useEffect(() => {
    const load = async () => setMessages((await chat(meetingId)).messages ?? []);
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [meetingId]);

  const send = (form: FormData) =>
    start(async () => {
      const result = await say(meetingId, String(form.get('text') ?? ''));
      setError(result.error ?? '');
      if (result.messages) setMessages(result.messages);
    });

  return (
    <Section title="Chat">
      {/* the box is laid out bottom-up, so the browser itself keeps the newest message in view */}
      <div className="chat">
        <ul className="m-0" aria-live="polite">
          {messages.map((m) => (
            <li key={m.id}><strong>{m.name}:</strong> {m.text}</li>
          ))}
        </ul>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form action={send} className="row">
        <input name="text" className="min-w-0 flex-1" aria-label="Message" placeholder="Message" maxLength={500} required autoComplete="off" />
        <Button type="submit" disabled={busy} className="h-10 px-4">Send</Button>
      </form>
    </Section>
  );
}
