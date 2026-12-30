'use client';
import { useT } from '@/components/lang';
import { Empty } from '@/components/empty';
import { Gull } from '@/components/gull';
import { LiveKitRoom, PreJoin, useLocalParticipant, useParticipants, useRoomContext } from '@livekit/components-react';
import '@livekit/components-styles';
import { ConnectionState, DisconnectReason, RoomEvent, VideoPreset, VideoPresets, type RemoteParticipant } from 'livekit-client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { poll } from '@/lib/poll';
import { spoke } from './actions';
import { setMic } from './mic';
import { flushNotes } from './notes';
import { notify } from './notices';
import { useSetPresence } from './presence';
import { Stage } from './stage';
import { Waiting } from './waiting';

type Props = { serverUrl: string; token: string; meetingId: string; preview: boolean; camBlocked: boolean; tutorId: string; startsAt: string; live: boolean };

// Send each viewer only the picture size their tile needs, and stop sending sizes nobody watches.
// Without these, one full class can use most of a month's free video download.
// Left alone, a laptop screen with 2 real pixels per point is sent pictures for 1, which look soft. 1.5 is the
// middle: sharper without asking for full-size video. Denser phone screens keep the library's own 2.
const density = typeof window === 'undefined' ? 1 : window.devicePixelRatio > 2 ? 2 : Math.min(window.devicePixelRatio, 1.5);
const options = {
  adaptiveStream: { pixelDensity: density },
  dynacast: true,
  // cameras: 540p is enough for a tile in a small group, and a full grid gets a lighter 360p (width, height, bits, frames)
  videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
  publishDefaults: {
    videoSimulcastLayers: [VideoPresets.h180, new VideoPreset(640, 360, 300_000, 20)],
    // a shared screen is sent at full size only, so the words on slides are never scaled down
    screenShareSimulcastLayers: [],
  },
};

/** Hands the microphone's state to the speaking card. */
function MicState() {
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  useEffect(() => {
    setMic({ on: isMicrophoneEnabled, turnOn: () => void localParticipant.setMicrophoneEnabled(true) });
    return () => setMic(null);
  }, [localParticipant, isMicrophoneEnabled]);
  return null;
}

/**
 * Counts the seconds this student speaks and sends only that number. Asked once a second, not timed between LiveKit's
 * "started" and "stopped": a connection lost in the middle of a word would leave it on "speaking".
 * Closing the page can lose the last 20 seconds; an answer that gets lost can count its seconds twice. Nothing is decided by it.
 */
function Speech({ meetingId, startsAt }: { meetingId: string; startsAt: string }) {
  const room = useRoomContext();
  useEffect(() => {
    let waiting = 0;
    let told = false;
    const started = () => Date.now() >= Date.parse(startsAt);
    const timer = setInterval(() => {
      const me = room.localParticipant;
      if (started() && room.state === ConnectionState.Connected && me.isMicrophoneEnabled && me.isSpeaking) waiting += 1;
    }, 1000);
    const send = async () => {
      // the first one goes out at 0 too: "said nothing" is not the same as "not measured"
      if (!started() || (told && !waiting)) return;
      const seconds = Math.min(60, waiting);
      waiting -= seconds;
      if (await spoke(meetingId, seconds).catch(() => false)) told = true;
      else waiting += seconds;
    };
    const stop = poll(send, 20_000);
    return () => {
      clearInterval(timer);
      stop();
      void send();
    };
  }, [room, meetingId, startsAt]);
  return null;
}

/** Tells the tutor who comes and goes. */
function Arrivals() {
  const t = useT();
  const room = useRoomContext();
  useEffect(() => {
    const joined = (p: RemoteParticipant) => notify(t(`${p.name} joined.`, `${p.name} đã vào lớp.`));
    // the reason is passed along with the event, though the types leave it out
    const left = (p: RemoteParticipant, reason?: DisconnectReason) => {
      // the tutor removed them, so it is not news
      if (reason !== DisconnectReason.PARTICIPANT_REMOVED) notify(t(`${p.name} left.`, `${p.name} đã rời lớp.`));
    };
    room.on(RoomEvent.ParticipantConnected, joined).on(RoomEvent.ParticipantDisconnected, left);
    return () => void room.off(RoomEvent.ParticipantConnected, joined).off(RoomEvent.ParticipantDisconnected, left);
  }, [room, t]);
  return null;
}

/** Tells the tutor's bar who is in the room. */
function Presence() {
  const set = useSetPresence();
  const key = [...new Set(useParticipants().map((p) => p.identity))].sort().join(',');
  useEffect(() => set(key ? key.split(',') : []), [key, set]);
  return null;
}

export function Room({ serverUrl, token, meetingId, preview, camBlocked, tutorId, startsAt, live }: Props) {
  const t = useT();
  const router = useRouter();
  // keep the first token: the page re-renders after tutor actions and must not reconnect
  const [first] = useState(token);
  const [choice, setChoice] = useState(preview ? null : { mic: true, camera: true });
  const [problem, setProblem] = useState('');
  const [removed, setRemoved] = useState(false);
  const [lost, setLost] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const explain = (e: Error) =>
    setProblem(e.name === 'NotAllowedError' ? t('Allow the camera and microphone for this site in your browser settings.', 'Hãy cho phép trang này dùng camera và micro trong cài đặt trình duyệt.') : t('Something went wrong with the video connection.', 'Kết nối video gặp trục trặc.'));
  // a reload throws away what is only on the page, so the notes are saved first
  const rejoin = async () => {
    if ((await flushNotes()) || unsaved) location.reload();
    else setUnsaved(true);
  };
  if (removed) {
    return (
      <div role="alert" className="room-removed">
        <Empty title={t('You were removed from this class.', 'Bạn đã bị đưa ra khỏi lớp này.')}>
          {t('If that was a mistake, the tutor can let you back in; then reload this page.', 'Nếu có nhầm lẫn, trợ giảng có thể cho bạn vào lại; sau đó hãy tải lại trang này.')}{' '}
          <Link href={`/meetings/${meetingId}`}>{t('Back to the class page', 'Về trang lớp học')}</Link>
        </Empty>
      </div>
    );
  }
  if (lost) {
    return (
      <div role="alert" className="room-removed room-lost">
        <Empty title={t('Connection lost.', 'Mất kết nối.')}>
          <button type="button" className="text-primary cursor-pointer font-bold underline" onClick={rejoin}>{unsaved ? t('Rejoin anyway', 'Vẫn vào lại') : t('Rejoin the class', 'Vào lại lớp')}</button>{' '}
          {t('or', 'hoặc')} <Link href={`/meetings/${meetingId}`}>{t('go back to the class page', 'về trang lớp học')}</Link>
          {unsaved && <span className="mt-2 block font-semibold">{t('Your last notes were not saved. They are below: wait until it says Saved, or copy them first.', 'Ghi chú gần nhất của bạn chưa được lưu. Ghi chú nằm bên dưới: hãy chờ đến khi hiện Đã lưu, hoặc sao chép trước.')}</span>}
        </Empty>
      </div>
    );
  }
  return (
    <>
      {problem && <p className="error" role="alert">{problem} {t('Reload the page to try again.', 'Hãy tải lại trang để thử lại.')}</p>}
      {choice ? (
        <LiveKitRoom
          serverUrl={serverUrl}
          token={first}
          options={options}
          connect
          audio={choice.mic}
          video={choice.camera}
          onDisconnected={(reason) => {
            // leaving on purpose or the class ending goes back to its page; anything else was not meant
            if (reason === DisconnectReason.CLIENT_INITIATED || reason === DisconnectReason.ROOM_DELETED) return void flushNotes().then(() => router.push(`/meetings/${meetingId}`));
            if (reason !== DisconnectReason.PARTICIPANT_REMOVED) return setLost(true);
            setRemoved(true);
            notify(t('You were removed from this class.', 'Bạn đã bị đưa ra khỏi lớp này.'));
          }}
          onError={explain}
          data-lk-theme="default"
          className="room-video relative"
        >
          <Stage />
          {!preview && <Arrivals />}
          {!preview && <Presence />}
          <MicState />
          {preview && <Waiting tutorId={tutorId} startsAt={startsAt} live={live} />}
          {preview && <Speech meetingId={meetingId} startsAt={startsAt} />}
        </LiveKitRoom>
      ) : (
        <>
          <div className="room-hello">
            <Gull pose="wait" className="sea-float" />
            <p>{t('Ready to dive in?', 'Sẵn sàng lặn xuống chưa?')}</p>
          </div>
          <div data-lk-theme="default">
            {/* the component insists on a name; the class already has one, so its box is hidden */}
            <PreJoin
              defaults={{ username: 'me', audioEnabled: false, videoEnabled: !camBlocked }}
              persistUserChoices={false}
              onValidate={() => true}
              joinLabel={t('Join class', 'Vào lớp')}
              micLabel={t('Microphone', 'Micro')}
              camLabel="Camera"
              userLabel={t('Name', 'Tên')}
              onSubmit={(v) => setChoice({ mic: v.audioEnabled, camera: v.videoEnabled && !camBlocked })}
              onError={explain}
            />
          </div>
        </>
      )}
    </>
  );
}
