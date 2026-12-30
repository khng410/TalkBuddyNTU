'use client';
import {
  CarouselLayout, DisconnectButton, FocusLayoutContainer, GridLayout, isTrackReference, LayoutContextProvider, LeaveIcon, MediaDeviceMenu,
  ParticipantName, ParticipantTile, RoomAudioRenderer, ScreenShareIcon, SpinnerIcon, StartMediaButton, TrackToggle, useConnectionState,
  useCreateLayoutContext, useLocalParticipant, useLocalParticipantPermissions, usePinnedTracks, useTrackRefContext, useTracks, VideoTrack,
  type TrackReferenceOrPlaceholder,
} from '@livekit/components-react';
import { ConnectionState, RoomEvent, Track } from 'livekit-client';
import { useEffect, useRef } from 'react';
import { useT } from '@/components/lang';

const same = (a: TrackReferenceOrPlaceholder, b?: TrackReferenceOrPlaceholder) => a.participant.identity === b?.participant.identity && a.source === b.source;

/**
 * The people and the buttons under them. It is LiveKit's own VideoConference put together from the same parts,
 * because that one has fixed English words; and without its chat, since ours is kept for after the class.
 */
export function Stage() {
  const layout = useCreateLayoutContext();
  const { dispatch } = layout.pin;
  const tracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }, { source: Track.Source.ScreenShare, withPlaceholder: false }],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
  );
  const large = usePinnedTracks(layout)?.[0];
  // the shared screen that was made large by itself, so that someone who makes it small again is left alone
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const screens = tracks.filter(isTrackReference).filter((t) => t.source === Track.Source.ScreenShare);
    const ready = screens.find((t) => t.publication.isSubscribed);
    if (!shown.current && ready) {
      dispatch?.({ msg: 'set_pin', trackReference: ready });
      shown.current = ready.publication.trackSid;
    } else if (shown.current && !screens.some((t) => t.publication.trackSid === shown.current)) {
      dispatch?.({ msg: 'clear_pin' });
      shown.current = null;
    } else if (large && !isTrackReference(large)) {
      // made large with the camera off, and now it is on
      const now = tracks.find((t) => same(t, large));
      if (now && isTrackReference(now)) dispatch?.({ msg: 'set_pin', trackReference: now });
    }
  }, [tracks, large, dispatch]);

  return (
    <div className="lk-video-conference">
      <LayoutContextProvider value={layout}>
        <div className="lk-video-conference-inner">
          {large ? (
            <div className="lk-focus-layout-wrapper">
              <FocusLayoutContainer>
                <CarouselLayout tracks={tracks.filter((t) => !same(t, large))}><Tile /></CarouselLayout>
                <Tile track={large} />
              </FocusLayoutContainer>
            </div>
          ) : (
            <div className="lk-grid-layout-wrapper"><GridLayout tracks={tracks}><Tile /></GridLayout></div>
          )}
          <Controls />
        </div>
      </LayoutContextProvider>
      <RoomAudioRenderer />
      <Connection />
    </div>
  );
}

/** One person, or the screen they share. In a grid the track comes from the grid. */
function Tile({ track }: { track?: TrackReferenceOrPlaceholder }) {
  return track ? <Picture track={track} /> : <FromGrid />;
}
const FromGrid = () => <Picture track={useTrackRefContext()} />;

function Picture({ track }: { track: TrackReferenceOrPlaceholder }) {
  const t = useT();
  if (track.source !== Track.Source.ScreenShare || !isTrackReference(track)) return <ParticipantTile trackRef={track} />;
  return (
    <ParticipantTile trackRef={track}>
      <VideoTrack trackRef={track} />
      <div className="lk-participant-metadata">
        <div className="lk-participant-metadata-item">
          <ScreenShareIcon style={{ marginRight: '0.25rem' }} />
          <span className="text-sm">{t('', 'Màn hình của ')}<ParticipantName />{t('’s screen', '')}</span>
        </div>
      </div>
    </ParticipantTile>
  );
}

// LiveKit's numbers for what the server allows a person to send; an empty list allows everything
const CAMERA = 1;
const MICROPHONE = 2;
const SCREEN = 3;

function Controls() {
  const t = useT();
  const allowed = useLocalParticipantPermissions();
  const { isScreenShareEnabled } = useLocalParticipant();
  const may = (source: number) => !!allowed?.canPublish && (!allowed.canPublishSources.length || allowed.canPublishSources.includes(source));
  const mic = t('Mic', 'Micro');
  const share = isScreenShareEnabled ? t('Stop sharing', 'Dừng chia sẻ') : t('Share screen', 'Chia sẻ màn hình');
  return (
    <div className="lk-control-bar">
      {may(MICROPHONE) && (
        <div className="lk-button-group">
          {/* the names stay for screen readers where the narrowest phones have no room for the words */}
          <TrackToggle source={Track.Source.Microphone} aria-label={mic}><span className="room-word max-[374px]:hidden">{mic}</span></TrackToggle>
          <div className="lk-button-group-menu"><MediaDeviceMenu kind="audioinput" aria-label={t('Choose a microphone', 'Chọn micro')} /></div>
        </div>
      )}
      {may(CAMERA) && (
        <div className="lk-button-group">
          <TrackToggle source={Track.Source.Camera} aria-label="Camera"><span className="room-word max-[374px]:hidden">Camera</span></TrackToggle>
          <div className="lk-button-group-menu"><MediaDeviceMenu kind="videoinput" aria-label={t('Choose a camera', 'Chọn camera')} /></div>
        </div>
      )}
      {may(SCREEN) && 'getDisplayMedia' in (navigator.mediaDevices ?? {}) && (
        <TrackToggle source={Track.Source.ScreenShare} captureOptions={{ audio: true, selfBrowserSurface: 'include' }} aria-label={share} title={share}><span className="max-[760px]:hidden">{share}</span></TrackToggle>
      )}
      <DisconnectButton><LeaveIcon /><span className="room-word">{t('Leave', 'Rời lớp')}</span></DisconnectButton>
      <StartMediaButton label={t('Turn the sound on', 'Bật âm thanh')} />
    </div>
  );
}

function Connection() {
  const t = useT();
  const state = useConnectionState();
  if (state === ConnectionState.Connected) return null;
  const text = state === ConnectionState.Connecting ? t('Connecting…', 'Đang kết nối…') : state === ConnectionState.Disconnected ? t('Disconnected', 'Đã ngắt kết nối') : t('Reconnecting…', 'Đang kết nối lại…');
  return (
    <div role="status" className="lk-toast lk-toast-connection-state">
      {state !== ConnectionState.Disconnected && <SpinnerIcon className="lk-spinner" />} {text}
    </div>
  );
}
