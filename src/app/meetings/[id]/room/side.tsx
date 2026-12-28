'use client';
import { useState } from 'react';
import { Chat } from './chat';
import { MyNotes } from './notes';
import { NewMessages, RoomTab } from './tab';

/** Beside the student's video: the chat, or their own notes. */
export function StudentSide({ meetingId, note }: { meetingId: string; note: string }) {
  const [tab, setTab] = useState<'chat' | 'notes'>('chat');
  const [messages, setMessages] = useState(0);
  const [seen, setSeen] = useState(0);
  const show = (next: typeof tab) => {
    if (next !== tab) setSeen(messages);
    setTab(next);
  };
  return (
    <section aria-label="Chat and notes" className="bg-card rounded-2xl border p-3 shadow-sm">
      <div className="bg-muted mb-3 flex gap-1 rounded-xl p-1">
        <RoomTab on={tab === 'chat'} onClick={() => show('chat')}>Chat{tab !== 'chat' && messages > seen && <NewMessages />}</RoomTab>
        <RoomTab on={tab === 'notes'} onClick={() => show('notes')}>My notes</RoomTab>
      </div>
      {/* both stay on the page: the chat keeps arriving, and what was typed stays */}
      <div className="room-pane" hidden={tab !== 'chat'}><Chat meetingId={meetingId} onCount={setMessages} /></div>
      <div className="room-pane overflow-y-auto" hidden={tab !== 'notes'}><MyNotes meetingId={meetingId} first={note} /></div>
    </section>
  );
}
