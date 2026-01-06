'use client';

import * as React from 'react';
import {
  CarouselLayout,
  ConnectionStateToast,
  FocusLayout,
  FocusLayoutContainer,
  GridLayout,
  LayoutContextProvider,
  ParticipantTile,
  RoomAudioRenderer,
  Chat,
  ControlBar,
} from '@livekit/components-react';
import {
  isEqualTrackRef,
  isTrackReference,
  isWeb,
  log,
  type TrackReferenceOrPlaceholder,
  type WidgetState,
} from '@livekit/components-core';
import { RoomEvent, Track } from 'livekit-client';
import { useCreateLayoutContext, usePinnedTracks, useTracks } from '@livekit/components-react';
import { Transcription, type Transcription as TranscriptionType } from '@/components/Transcription';
import type { MessageFormatter } from '@livekit/components-react';

export interface CustomVideoConferenceProps extends React.HTMLAttributes<HTMLDivElement> {
  chatMessageFormatter?: MessageFormatter;
  SettingsComponent?: React.ComponentType;
  transcriptions?: TranscriptionType[];
  onCloseTranscription?: () => void;
}

export function CustomVideoConference({
  chatMessageFormatter,
  SettingsComponent,
  transcriptions = [],
  onCloseTranscription,
  ...props
}: CustomVideoConferenceProps) {
  // ✅ Separate state for LiveKit's widgets (chat, settings)
  const [widgetState, setWidgetState] = React.useState<WidgetState>({
    showChat: false,
    unreadMessages: 0,
    showSettings: false,
  });

  // ✅ Separate state for OUR custom transcription feature
  const [showTranscription, setShowTranscription] = React.useState(false);

  const lastAutoFocusedScreenShareTrack = React.useRef<TrackReferenceOrPlaceholder | null>(null);

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged], onlySubscribed: false },
  );

  // ✅ Simple widget update - no custom state management
  const widgetUpdate = React.useCallback((state: WidgetState) => {
    log.debug('updating widget state', state);
    setWidgetState(state);
  }, []);

  const layoutContext = useCreateLayoutContext();

  const screenShareTracks = tracks
    .filter(isTrackReference)
    .filter((track) => track.publication.source === Track.Source.ScreenShare);

  const focusTrack = usePinnedTracks(layoutContext)?.[0];
  const carouselTracks = tracks.filter((track) => !isEqualTrackRef(track, focusTrack));

  React.useEffect(() => {
    // Auto-focus screen share logic
    if (
      screenShareTracks.some((track) => track.publication.isSubscribed) &&
      lastAutoFocusedScreenShareTrack.current === null
    ) {
      log.debug('Auto set screen share focus:', { newScreenShareTrack: screenShareTracks[0] });
      layoutContext.pin.dispatch?.({ msg: 'set_pin', trackReference: screenShareTracks[0] });
      lastAutoFocusedScreenShareTrack.current = screenShareTracks[0];
    } else if (
      lastAutoFocusedScreenShareTrack.current &&
      !screenShareTracks.some(
        (track) =>
          track.publication.trackSid ===
          lastAutoFocusedScreenShareTrack.current?.publication?.trackSid,
      )
    ) {
      log.debug('Auto clearing screen share focus.');
      layoutContext.pin.dispatch?.({ msg: 'clear_pin' });
      lastAutoFocusedScreenShareTrack.current = null;
    }
    if (focusTrack && !isTrackReference(focusTrack)) {
      const updatedFocusTrack = tracks.find(
        (tr) =>
          tr.participant.identity === focusTrack.participant.identity &&
          tr.source === focusTrack.source,
      );
      if (updatedFocusTrack !== focusTrack && isTrackReference(updatedFocusTrack)) {
        layoutContext.pin.dispatch?.({ msg: 'set_pin', trackReference: updatedFocusTrack });
      }
    }
  }, [
    screenShareTracks
      .map((ref) => `${ref.publication.trackSid}_${ref.publication.isSubscribed}`)
      .join(),
    focusTrack?.publication?.trackSid,
    tracks,
    layoutContext.pin,
  ]);

  // ✅ Handler to toggle transcription (separate from LiveKit state)
  const handleToggleTranscription = React.useCallback(() => {
    setShowTranscription((prev) => !prev);
  }, []);

  // ✅ Handler to close transcription
  const handleCloseTranscription = React.useCallback(() => {
    setShowTranscription(false);
    onCloseTranscription?.();
  }, [onCloseTranscription]);

  // ✅ Wrap SettingsComponent to pass transcription handlers
  const EnhancedSettingsComponent = React.useMemo(() => {
    if (!SettingsComponent) return undefined;
    
    return (props: any) => (
      <SettingsComponent 
        {...props} 
        onOpenTranscription={handleToggleTranscription}
        transcriptionOpen={showTranscription}
      />
    );
  }, [SettingsComponent, handleToggleTranscription, showTranscription]);

  return (
    <div className="lk-video-conference" {...props}>
      {isWeb() && (
        <LayoutContextProvider
          value={layoutContext}
          onWidgetChange={widgetUpdate}
        >
          <div className="lk-video-conference-inner">
            {!focusTrack ? (
              <div className="lk-grid-layout-wrapper">
                <GridLayout tracks={tracks}>
                  <ParticipantTile />
                </GridLayout>
              </div>
            ) : (
              <div className="lk-focus-layout-wrapper">
                <FocusLayoutContainer>
                  <CarouselLayout tracks={carouselTracks}>
                    <ParticipantTile />
                  </CarouselLayout>
                  {focusTrack && <FocusLayout trackRef={focusTrack} />}
                </FocusLayoutContainer>
              </div>
            )}
            <ControlBar controls={{ chat: true, settings: !!EnhancedSettingsComponent }} />
          </div>

          {/* Chat Component - hide when transcription is open */}
          <Chat
            style={{ display: widgetState.showChat && !showTranscription ? 'grid' : 'none' }}
            messageFormatter={chatMessageFormatter}
          />

          {/* Transcription Component - separate from LiveKit's widget system */}
          {showTranscription && (
            <div className="lk-chat" style={{ display: 'grid' }}>
              <Transcription 
                transcriptions={transcriptions}
                onClose={handleCloseTranscription}
              />
            </div>
          )}

          {/* Settings Modal */}
          {EnhancedSettingsComponent && (
            <div
              className="lk-settings-menu-modal"
              style={{ display: widgetState.showSettings ? 'block' : 'none' }}
            >
              <EnhancedSettingsComponent />
            </div>
          )}
        </LayoutContextProvider>
      )}
      <RoomAudioRenderer />
      <ConnectionStateToast />
    </div>
  );
}