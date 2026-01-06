'use client';
import * as React from 'react';
import { Track } from 'livekit-client';
import {
  useMaybeLayoutContext,
  MediaDeviceMenu,
  TrackToggle,
  useRoomContext,
  useIsRecording,
} from '@livekit/components-react';
import styles from '../styles/SettingsMenu.module.css';
import { CameraSettings } from './CameraSettings';
import { MicrophoneSettings } from './MicrophoneSettings';

/**
 * @alpha
 */
export interface SettingsMenuProps extends React.HTMLAttributes<HTMLDivElement> {
  onOpenTranscription?: () => void;
  transcriptionOpen?: boolean;
}

/**
 * @alpha
 */
export function SettingsMenu({ onOpenTranscription, transcriptionOpen, ...props }: SettingsMenuProps) {
  const layoutContext = useMaybeLayoutContext();
  const room = useRoomContext();
  const recordingEndpoint = process.env.NEXT_PUBLIC_LK_RECORD_ENDPOINT;

  const settings = React.useMemo(() => {
    return {
      media: { camera: true, microphone: true, label: 'Media Devices', speaker: true },
      session: { label: 'Session', recording: recordingEndpoint, transcription: true },
    };
  }, [recordingEndpoint]);

  const tabs = React.useMemo(
    () => Object.keys(settings).filter((t) => settings[t as keyof typeof settings] !== undefined) as Array<keyof typeof settings>,
    [settings],
  );
  const [activeTab, setActiveTab] = React.useState(tabs[0]);

  const isRecording = useIsRecording();
  const [initialRecStatus, setInitialRecStatus] = React.useState(isRecording);
  const [processingRecRequest, setProcessingRecRequest] = React.useState(false);

  React.useEffect(() => {
    if (initialRecStatus !== isRecording) {
      setProcessingRecRequest(false);
    }
  }, [isRecording, initialRecStatus]);

  const toggleRoomRecording = async () => {
    if (!recordingEndpoint) {
      throw TypeError('No recording endpoint specified');
    }
    if (room.isE2EEEnabled) {
      throw Error('Recording of encrypted meetings is currently not supported');
    }
    setProcessingRecRequest(true);
    setInitialRecStatus(isRecording);
    let response: Response;
    if (isRecording) {
      response = await fetch(recordingEndpoint + `/stop?roomName=${room.name}`);
    } else {
      response = await fetch(recordingEndpoint + `/start?roomName=${room.name}`);
    }
    if (response.ok) {
      // Success
    } else {
      console.error(
        'Error handling recording request, check server logs:',
        response.status,
        response.statusText,
      );
      setProcessingRecRequest(false);
    }
  };

  return (
    <div 
      className="settings-menu" 
      style={{ 
        width: '100%', 
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '600px',
      }} 
      {...props}
    >
      {/* Compact Header */}
      <div style={{
        padding: '14px 20px',
        borderBottom: '1px solid var(--lk-border-color)',
      }}>
        <h2 style={{
          margin: 0,
          fontSize: '18px',
          fontWeight: '600',
          color: 'var(--lk-fg-primary)',
        }}>
          Settings
        </h2>
      </div>

      {/* Tabs Navigation */}
      <div className={styles.tabs} style={{
        display: 'flex',
        gap: '4px',
        padding: '10px 20px',
        borderBottom: '1px solid var(--lk-border-color)',
        backgroundColor: 'var(--lk-bg-surface)',
      }}>
        {tabs.map(
          (tab) =>
            settings[tab] && (
              <button
                className={`${styles.tab} lk-button`}
                key={tab}
                onClick={() => setActiveTab(tab)}
                aria-pressed={tab === activeTab}
                style={{
                  padding: '7px 14px',
                  fontSize: '13px',
                  fontWeight: '500',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: tab === activeTab ? 'var(--lk-accent-primary)' : 'transparent',
                  color: tab === activeTab ? 'white' : 'var(--lk-fg-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                {
                  // @ts-ignore
                  settings[tab].label
                }
              </button>
            ),
        )}
      </div>

      {/* Tab Content - Scrollable */}
      <div 
        className="tab-content" 
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px',
        }}
      >
        {/* MEDIA TAB */}
        {activeTab === 'media' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {settings.media && settings.media.camera && (
              <div>
                <h3 style={{
                  margin: '0 0 10px 0',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--lk-fg-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}>
                  Camera
                </h3>
                <section>
                  <CameraSettings />
                </section>
              </div>
            )}
            {settings.media && settings.media.microphone && (
              <div>
                <h3 style={{
                  margin: '0 0 10px 0',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--lk-fg-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}>
                  Microphone
                </h3>
                <section>
                  <MicrophoneSettings />
                </section>
              </div>
            )}
            {settings.media && settings.media.speaker && (
              <div>
                <h3 style={{
                  margin: '0 0 10px 0',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--lk-fg-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}>
                  Speaker & Headphones
                </h3>
                <section className="lk-button-group">
                  <span className="lk-button">Audio Output</span>
                  <div className="lk-button-group-menu">
                    <MediaDeviceMenu kind="audiooutput"></MediaDeviceMenu>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}

        {/* SESSION TAB - Recording + Transcription */}
        {activeTab === 'session' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Recording Section */}
            {recordingEndpoint && (
              <div>
                <h3 style={{
                  margin: '0 0 12px 0',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--lk-fg-primary)',
                }}>
                  Recording
                </h3>
                
                {/* Recording Status */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '6px',
                  backgroundColor: isRecording 
                    ? 'rgba(239, 68, 68, 0.08)' 
                    : 'var(--lk-bg-surface)',
                  border: `1px solid ${isRecording ? 'rgba(239, 68, 68, 0.25)' : 'var(--lk-border-color)'}`,
                  marginBottom: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}>
                  <div style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: isRecording ? '#EF4444' : '#9CA3AF',
                    flexShrink: 0,
                    animation: isRecording ? 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' : 'none',
                  }} />
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: '13px',
                      fontWeight: '500',
                      color: isRecording ? '#EF4444' : 'var(--lk-fg-secondary)',
                      marginBottom: '2px',
                    }}>
                      {isRecording ? 'Recording Active' : 'Not Recording'}
                    </div>
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--lk-fg-secondary)',
                      lineHeight: '1.4',
                    }}>
                      {isRecording
                        ? 'Session is being recorded'
                        : 'Click to start recording'}
                    </div>
                  </div>
                </div>

                <button 
                  disabled={processingRecRequest} 
                  onClick={() => toggleRoomRecording()}
                  className="lk-button"
                  style={{
                    width: '100%',
                    padding: '10px 16px',
                    fontSize: '13px',
                    fontWeight: '500',
                    borderRadius: '6px',
                    backgroundColor: isRecording 
                      ? 'rgba(239, 68, 68, 0.1)' 
                      : 'var(--lk-accent-primary)',
                    color: isRecording ? '#EF4444' : 'white',
                    border: isRecording ? '1px solid rgba(239, 68, 68, 0.3)' : 'none',
                    cursor: processingRecRequest ? 'not-allowed' : 'pointer',
                    opacity: processingRecRequest ? 0.6 : 1,
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!processingRecRequest) {
                      e.currentTarget.style.opacity = '0.9';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!processingRecRequest) {
                      e.currentTarget.style.opacity = '1';
                    }
                  }}
                >
                  {processingRecRequest 
                    ? 'Processing...' 
                    : isRecording ? 'Stop Recording' : 'Start Recording'}
                </button>
              </div>
            )}

            {/* Divider */}
            {recordingEndpoint && (
              <div style={{
                height: '1px',
                backgroundColor: 'var(--lk-border-color)',
              }} />
            )}

            {/* Transcription Section */}
            <div>
              <h3 style={{
                margin: '0 0 12px 0',
                fontSize: '14px',
                fontWeight: '600',
                color: 'var(--lk-fg-primary)',
              }}>
                Transcription
              </h3>
              
              {/* Transcription Status */}
              <div style={{
                padding: '12px 14px',
                borderRadius: '6px',
                backgroundColor: transcriptionOpen 
                  ? 'rgba(59, 130, 246, 0.08)' 
                  : 'var(--lk-bg-surface)',
                border: `1px solid ${transcriptionOpen ? 'rgba(59, 130, 246, 0.25)' : 'var(--lk-border-color)'}`,
                marginBottom: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: transcriptionOpen ? '#3B82F6' : '#9CA3AF',
                  flexShrink: 0,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: '500',
                    color: transcriptionOpen ? '#3B82F6' : 'var(--lk-fg-secondary)',
                    marginBottom: '2px',
                  }}>
                    {transcriptionOpen ? 'Transcription Visible' : 'Transcription Hidden'}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--lk-fg-secondary)',
                    lineHeight: '1.4',
                  }}>
                    {transcriptionOpen 
                      ? 'Real-time text visible in sidebar'
                      : 'Click to view conversation text'}
                  </div>
                </div>
              </div>

              <button 
                className="lk-button"
                onClick={() => {
                  if (onOpenTranscription) {
                    onOpenTranscription();
                    layoutContext?.widget.dispatch?.({ msg: 'toggle_settings' });
                  }
                }}
                style={{
                  width: '100%',
                  padding: '10px 16px',
                  fontSize: '13px',
                  fontWeight: '500',
                  borderRadius: '6px',
                  backgroundColor: transcriptionOpen 
                    ? 'rgba(59, 130, 246, 0.1)' 
                    : 'var(--lk-accent-primary)',
                  color: transcriptionOpen ? '#3B82F6' : 'white',
                  border: transcriptionOpen ? '1px solid rgba(59, 130, 246, 0.3)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = '0.9';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = '1';
                }}
              >
                {transcriptionOpen ? 'Hide Transcription' : 'Show Transcription'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Footer */}
      <div style={{ 
        padding: '10px 20px',
        borderTop: '1px solid var(--lk-border-color)',
        backgroundColor: 'var(--lk-bg-surface)',
      }}>
        <button
          className="lk-button"
          onClick={() => layoutContext?.widget.dispatch?.({ msg: 'toggle_settings' })}
          style={{
            width: '100%',
            padding: '8px',
            fontSize: '13px',
            fontWeight: '500',
            borderRadius: '5px',
            backgroundColor: 'transparent',
            border: '1px solid var(--lk-border-color)',
            color: 'var(--lk-fg-primary)',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--lk-bg-surface)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          Close
        </button>
      </div>

      {/* CSS for pulse animation */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}