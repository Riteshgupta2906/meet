'use client';
import React from 'react';
import { decodePassphrase } from '@/lib/client-utils';
import { DebugMode } from '@/lib/Debug';
import { KeyboardShortcuts } from '@/lib/KeyboardShortcuts';
import { RecordingIndicator } from '@/lib/RecordingIndicator';
import { SettingsMenu } from '@/lib/SettingsMenu';
import { ConnectionDetails } from '@/lib/types';
import {
  formatChatMessageLinks,
  LocalUserChoices,
  PreJoin,
  RoomContext,
  VideoConference,
} from '@livekit/components-react';
import {
  ExternalE2EEKeyProvider,
  RoomOptions,
  VideoCodec,
  VideoPresets,
  Room,
  DeviceUnsupportedError,
  RoomConnectOptions,
  RoomEvent,
  TrackPublishDefaults,
  VideoCaptureOptions,
  DataPacket_Kind,
  RemoteParticipant,
  TranscriptionSegment,
  Participant,
} from 'livekit-client';
import { useRouter } from 'next/navigation';
import { useSetupE2EE } from '@/lib/useSetupE2EE';
import { useLowCPUOptimizer } from '@/lib/usePerfomanceOptimiser';
import { TranscriptionTile, Transcription as TranscriptionType } from '@/components/TranscriptionTile';
import { Transcription } from '@/components/Transcription';
import { CustomVideoConference } from './components/CustomVideoConference';
const CONN_DETAILS_ENDPOINT =
  process.env.NEXT_PUBLIC_CONN_DETAILS_ENDPOINT ?? '/api/connection-details';
const SHOW_SETTINGS_MENU = process.env.NEXT_PUBLIC_SHOW_SETTINGS_MENU == 'true';

export function PageClientImpl(props: {
  roomName: string;
  region?: string;
  hq: boolean;
  codec: VideoCodec;
}) {
  const [preJoinChoices, setPreJoinChoices] = React.useState<LocalUserChoices | undefined>(
    undefined,
  );
  const preJoinDefaults = React.useMemo(() => {
    return {
      username: '',
      videoEnabled: true,
      audioEnabled: true,
    };
  }, []);
  const [connectionDetails, setConnectionDetails] = React.useState<ConnectionDetails | undefined>(
    undefined,
  );

  const handlePreJoinSubmit = React.useCallback(
    async (values: LocalUserChoices) => {
      setPreJoinChoices(values);
      const url = new URL(CONN_DETAILS_ENDPOINT, window.location.origin);
      url.searchParams.append('roomName', props.roomName);
      url.searchParams.append('participantName', values.username);
      if (props.region) {
        url.searchParams.append('region', props.region);
      }
      const connectionDetailsResp = await fetch(url.toString());
      const connectionDetailsData = await connectionDetailsResp.json();
      setConnectionDetails(connectionDetailsData);
    },
    [props.roomName, props.region],
  );

  const handlePreJoinError = React.useCallback((e: any) => console.error(e), []);

  return (
    <main data-lk-theme="default" style={{ height: '100%' }}>
      {connectionDetails === undefined || preJoinChoices === undefined ? (
        <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
          <PreJoin
            defaults={preJoinDefaults}
            onSubmit={handlePreJoinSubmit}
            onError={handlePreJoinError}
          />
        </div>
      ) : (
        <VideoConferenceComponent
          connectionDetails={connectionDetails}
          userChoices={preJoinChoices}
          options={{ codec: props.codec, hq: props.hq }}
        />
      )}
    </main>
  );
}

function VideoConferenceComponent(props: {
  userChoices: LocalUserChoices;
  connectionDetails: ConnectionDetails;
  options: {
    hq: boolean;
    codec: VideoCodec;
  };
}) {
  const keyProvider = React.useMemo(() => new ExternalE2EEKeyProvider(), []);
  const { worker, e2eePassphrase } = useSetupE2EE();
  const e2eeEnabled = !!(e2eePassphrase && worker);
  const [e2eeSetupComplete, setE2eeSetupComplete] = React.useState(false);
  const [transcriptions, setTranscriptions] = React.useState<TranscriptionType[]>([]);
  
  // State for the question ID
  const [currentQuestionId, setCurrentQuestionId] = React.useState<string | null>(null);

  // Create a Ref to hold the currentQuestionId
  const questionIdRef = React.useRef(currentQuestionId);

  // Keep the Ref in sync with the state
  React.useEffect(() => {
    questionIdRef.current = currentQuestionId;
  }, [currentQuestionId]);

  const roomOptions = React.useMemo((): RoomOptions => {
    let videoCodec: VideoCodec | undefined = props.options.codec ? props.options.codec : 'vp9';
    if (e2eeEnabled && (videoCodec === 'av1' || videoCodec === 'vp9')) {
      videoCodec = undefined;
    }
    const videoCaptureDefaults: VideoCaptureOptions = {
      deviceId: props.userChoices.videoDeviceId ?? undefined,
      resolution: props.options.hq ? VideoPresets.h2160 : VideoPresets.h720,
    };
    const publishDefaults: TrackPublishDefaults = {
      dtx: false,
      videoSimulcastLayers: props.options.hq
        ? [VideoPresets.h1080, VideoPresets.h720]
        : [VideoPresets.h540, VideoPresets.h216],
      red: !e2eeEnabled,
      videoCodec,
    };
    return {
      videoCaptureDefaults: videoCaptureDefaults,
      publishDefaults: publishDefaults,
      audioCaptureDefaults: {
        deviceId: props.userChoices.audioDeviceId ?? undefined,
      },
      adaptiveStream: true,
      dynacast: true,
      e2ee: keyProvider && worker && e2eeEnabled ? { keyProvider, worker } : undefined,
      singlePeerConnection: true,
    };
  }, [props.userChoices, props.options.hq, props.options.codec, e2eeEnabled, keyProvider, worker]);

  const room = React.useMemo(() => new Room(roomOptions), [roomOptions]);

  React.useEffect(() => {
    if (e2eeEnabled) {
      keyProvider
        .setKey(decodePassphrase(e2eePassphrase))
        .then(() => {
          room.setE2EEEnabled(true).catch((e) => {
            if (e instanceof DeviceUnsupportedError) {
              alert(
                `You're trying to join an encrypted meeting, but your browser does not support it. Please update it to the latest version and try again.`,
              );
              console.error(e);
            } else {
              throw e;
            }
          });
        })
        .then(() => setE2eeSetupComplete(true));
    } else {
      setE2eeSetupComplete(true);
    }
  }, [e2eeEnabled, room, e2eePassphrase, keyProvider]);

  const connectOptions = React.useMemo((): RoomConnectOptions => {
    return {
      autoSubscribe: true,
    };
  }, []);

  const router = useRouter();
  const handleOnLeave = React.useCallback(() => router.push('/'), [router]);

  const handleError = React.useCallback((error: Error) => {
    console.error(error);
    alert(`Encountered an unexpected error, check the console logs for details: ${error.message}`);
  }, []);

  const handleEncryptionError = React.useCallback((error: Error) => {
    console.error(error);
    alert(
      `Encountered an unexpected encryption error, check the console logs for details: ${error.message}`,
    );
  }, []);

  const handleDataReceived = React.useCallback(
    (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      kind?: DataPacket_Kind,
      topic?: string,
    ) => {
      try {
        const decoder = new TextDecoder();
        const data = JSON.parse(decoder.decode(payload));
        
        console.log('Data message received:', data);
        
        // Handle metadata updates (like question_id tracking)
        if (data.type === 'transcription' && data.question_id) {
          setCurrentQuestionId(data.question_id);
          console.log('Current question ID updated:', data.question_id);
        }
      } catch (error) {
        console.error('Error parsing data message:', error);
      }
    },
    [],
  );

  React.useEffect(() => {
    room.on(RoomEvent.Disconnected, handleOnLeave);
    room.on(RoomEvent.EncryptionError, handleEncryptionError);
    room.on(RoomEvent.MediaDevicesError, handleError);
    room.on(RoomEvent.DataReceived, handleDataReceived);

    // Track cleanup functions
    const cleanupFns: Function[] = [];
    // --- 1. Agent Streaming Handler ---
    try {
      const unregisterAgentStream = room.registerTextStreamHandler(
        'agent_transcription',
        async (reader, participantInfo) => {
          const streamId = reader.info.id;
          console.log('Agent transcription stream started:', streamId);
          
          // Add a new transcription entry for this stream
          setTranscriptions((prev) => [
            ...prev,
            {
              speaker: 'interviewer',
              text: '', // Start empty
              timestamp: new Date().toISOString(),
              isFinal: false,
              questionId: questionIdRef.current || undefined,
              _streamId: streamId, // Internal tracking ID
            } as TranscriptionType & { _streamId?: string },
          ]);

          // Iterate over chunks as they arrive
          for await (const chunk of reader) {
            console.log('Agent transcription chunk:', chunk);
            setTranscriptions((prev) => {
              const newArr = [...prev];
              // Find the entry corresponding to this stream
              const index = newArr.findIndex((t: any) => t._streamId === streamId);
              if (index !== -1) {
                newArr[index] = {
                  ...newArr[index],
                  text: newArr[index].text + chunk,
                };
              }
              return newArr;
            });
          }

          // Mark as final when stream closes
          setTranscriptions((prev) => {
            const newArr = [...prev];
            const index = newArr.findIndex((t: any) => t._streamId === streamId);
            if (index !== -1) {
              newArr[index] = {
                ...newArr[index],
                isFinal: true,
              };
            }
            return newArr;
          });
        }
      );
      cleanupFns.push(unregisterAgentStream);
    } catch (error) {
       console.warn('Failed to register agent text stream handler:', error);
    }

    // --- 2. Regular/Legacy Transcription Handler (for user speech or fallbacks) ---
    try {
      const unregisterLkStream = room.registerTextStreamHandler(
        'lk.transcription',
        async (reader, participantInfo) => {
          try {
            const message = await reader.readAll();
            console.log('Regular transcription message:', message);
            
            const isFinal = reader.info.attributes['lk.transcription_final'] === 'true';
            
            // Avoid adding agent transcripts here if they are already handled by agent_transcription
            // We can check if speaker is local (user)
            const isLocalParticipant = participantInfo.identity === room.localParticipant.identity;
            
            // Only proceed if it's the user OR if it's the agent but not covered by our stream (fallback logic)
            // Ideally, we prefer the 'agent_transcription' for the agent.
            
            if (isFinal && message.trim()) {
              setTranscriptions((prev) => [
                ...prev,
                {
                  speaker: isLocalParticipant ? 'candidate' : 'interviewer',
                  text: message,
                  timestamp: new Date().toISOString(),
                  isFinal: true,
                  questionId: questionIdRef.current || undefined,
                },
              ]);
            }
          } catch (error) {
            console.error('Error reading text stream:', error);
          }
        }
      );
      cleanupFns.push(unregisterLkStream);
    } catch (error) {
       console.warn('Failed to register text stream handler:', error);
    }

    if (e2eeSetupComplete) {
      room
        .connect(
          props.connectionDetails.serverUrl,
          props.connectionDetails.participantToken,
          connectOptions,
        )
        .catch((error) => {
          handleError(error);
        });

      if (props.userChoices.videoEnabled) {
        room.localParticipant.setCameraEnabled(true).catch((error) => {
          handleError(error);
        });
      }
      if (props.userChoices.audioEnabled) {
        room.localParticipant.setMicrophoneEnabled(true).catch((error) => {
          handleError(error);
        });
      }
    }

    return () => {
      room.off(RoomEvent.Disconnected, handleOnLeave);
      room.off(RoomEvent.EncryptionError, handleEncryptionError);
      room.off(RoomEvent.MediaDevicesError, handleError);
      room.off(RoomEvent.DataReceived, handleDataReceived);
      cleanupFns.forEach(fn => fn && fn());
      room.disconnect();
    };
  }, [
    e2eeSetupComplete,
    room,
    props.connectionDetails,
    props.userChoices,
    connectOptions,
    handleOnLeave,
    handleError,
    handleEncryptionError,
    handleDataReceived,
  ]);

  const lowPowerMode = useLowCPUOptimizer(room);

  React.useEffect(() => {
    if (lowPowerMode) {
      console.warn('Low power mode enabled');
    }
  }, [lowPowerMode]);

  // State for transcription drawer
  const [showTranscription, setShowTranscription] = React.useState(false);

  const CustomSettingsMenu = React.useCallback(
    (props: any) => (
      <SettingsMenu 
        {...props} 
        onOpenTranscription={() => setShowTranscription(true)} 
      />
    ),
    [],
  );

  return (
    <div className="lk-room-container">
      <RoomContext.Provider value={room}>
        <KeyboardShortcuts />
        <CustomVideoConference
          chatMessageFormatter={formatChatMessageLinks}
          SettingsComponent={SHOW_SETTINGS_MENU ? SettingsMenu : undefined}
          transcriptions={transcriptions} // Pass transcriptions here
        />
        <DebugMode />
        <RecordingIndicator />
      </RoomContext.Provider>
    </div>
  );
}