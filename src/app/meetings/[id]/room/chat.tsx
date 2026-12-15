'use client';
import { Gull } from '@/components/gull';
import { Section } from '@/components/section';
import { Button } from '@/components/ui/button';
import { clockVN } from '@/lib/time';
import { SendHorizontal } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { chat, say } from './actions';

type Message = { id: number; name: string; text: string; at: string; mine: boolean; tutor: boolean };

// the circle behind a person's initial: the same name always gets the same colour
const colours = ['bg-[#ff7a59]', 'bg-[#ffb627]', 'bg-[#7fd1d8]', 'bg-[#c86bd1] text-white!', 'bg-[#4aaebd]', 'bg-[#ff5d8f]'];
const colourOf = (name: string) => colours[[...name].reduce((sum, ch) => sum + ch.codePointAt(0)!, 0) % colours.length];
// Vietnamese names end with the given name, the one people are called by
const initial = (name: string) => name.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? '?';

export function Messages({ messages }: { messages: Message[] }) {
  return (
    <ul className="m-0 flex flex-col gap-2.5" aria-live="polite">
      {messages.map((m) => (
        <li key={m.id} className={`flex items-end gap-2 ${m.mine ? 'flex-row-reverse' : ''}`}>
          {!m.mine && (
            <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold text-[#0b2a42] ${colourOf(m.name)}`}>
              {initial(m.name)}
            </span>
          )}
          <div className={`flex min-w-0 max-w-[85%] flex-col ${m.mine ? 'items-end' : 'items-start'}`}>
            <span className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs">
              <span className={m.mine ? 'sr-only' : 'text-foreground font-semibold'}>{m.mine ? 'You' : m.name}</span>
              {m.tutor && <span className="bg-cta text-cta-foreground rounded-full px-1.5 font-bold">Tutor</span>}
              <time dateTime={m.at}>{clockVN(m.at)}</time>
            </span>
            <span className={`rounded-2xl px-3 py-1.5 wrap-anywhere ${m.mine ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-secondary text-secondary-foreground rounded-bl-sm'}`}>
              {m.text}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Class chat goes through our server, so it can be kept for the memo. */
export function Chat({ meetingId }: { meetingId: string }) {
  // null until the first answer, so the greeting does not flash before the messages arrive
  const [messages, setMessages] = useState<Message[] | null>(null);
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
        {messages?.length === 0 ? (
          <p className="text-muted-foreground m-0 flex shrink-0 items-center justify-center gap-2 text-sm">
            <Gull pose="wait" className="size-9" /> Say hello!
          </p>
        ) : (
          <Messages messages={messages ?? []} />
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form action={send} className="row flex-nowrap">
        <input name="text" className="min-w-0 flex-1 rounded-full! px-4" aria-label="Message" placeholder="Message" maxLength={500} required autoComplete="off" />
        <Button type="submit" disabled={busy} className="size-10 shrink-0 rounded-full p-0" aria-label="Send">
          <SendHorizontal />
        </Button>
      </form>
    </Section>
  );
}
