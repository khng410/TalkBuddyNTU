import { expect, test } from 'vitest';
import { noticesFor } from '@/lib/notices';

const seat = { host: false as const, handRaised: false, micAllowed: true, camBlocked: false, card: null, speaker: null, yourTurn: false };
const student = (id: string, handRaisedAt: string | null) => ({ id, name: id, handRaisedAt, micAllowed: true, camBlocked: false });
const room = (...students: ReturnType<typeof student>[]) => ({ host: true as const, students, removed: [], card: null, speaker: null, speakerId: null });

test('a student is told when the tutor changes their mic or camera', () => {
  expect(noticesFor(seat, { ...seat, micAllowed: false, camBlocked: true })).toEqual([
    'The tutor turned your microphone off.',
    'The tutor turned your camera off.',
  ]);
  expect(noticesFor({ ...seat, micAllowed: false, camBlocked: true }, seat)).toEqual([
    'You can use your microphone again.',
    'You can use your camera again.',
  ]);
  expect(noticesFor(seat, { ...seat, yourTurn: true })).toEqual(['Your turn to speak!']);
  // their own hand is not news to them
  expect(noticesFor(seat, { ...seat, handRaised: true })).toEqual([]);
});

test('a tutor is told once when a hand goes up', () => {
  const up = room(student('An', '2026-01-01'), student('Binh', null));
  expect(noticesFor(room(student('An', null), student('Binh', null)), up)).toEqual(['An raised a hand.']);
  expect(noticesFor(up, up)).toEqual([]);
  expect(noticesFor(up, room(student('An', null)))).toEqual([]);
});
