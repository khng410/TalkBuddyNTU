import type { RoomState } from './room';

/** What is worth telling the person about, between one look at the room and the next. */
export function noticesFor(before: RoomState, after: RoomState): string[] {
  if (before.host && after.host) {
    const up = new Set(before.students.filter((s) => s.handRaisedAt).map((s) => s.id));
    const told = after.students.filter((s) => s.handRaisedAt && !up.has(s.id)).map((s) => `${s.name} raised a hand.`);
    if (after.sign && (after.sign !== before.sign || after.speakerId !== before.speakerId)) {
      told.push(after.sign === 'help' ? `${after.speaker} would like help.` : `${after.speaker} passed this time.`);
    }
    return told;
  }
  if (before.host || after.host) return [];
  const notices: string[] = [];
  if (after.yourTurn && !before.yourTurn) notices.push('Your turn to speak!');
  if (before.micAllowed !== after.micAllowed) {
    notices.push(after.micAllowed ? 'You can use your microphone again.' : 'The tutor turned your microphone off.');
  }
  if (before.camBlocked !== after.camBlocked) {
    notices.push(after.camBlocked ? 'The tutor turned your camera off.' : 'You can use your camera again.');
  }
  return notices;
}
