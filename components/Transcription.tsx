import * as React from 'react';
import { type Transcription } from './TranscriptionTile';
import { useTranscriptions } from '@livekit/components-react';

export interface TranscriptionProps {
  transcriptions: Transcription[];
  onClose: () => void;
}

const StreamingText = ({ text, wpm = 200 }: { text: string; wpm?: number }) => {
  const [displayedText, setDisplayedText] = React.useState('');

  React.useEffect(() => {
    // Standard average word length is 5 characters
    // chars_per_second = (wpm * 5) / 60
    // ms_per_char = 1000 / chars_per_second = 1000 / ((wpm * 5) / 60) = (1000 * 60) / (wpm * 5) = 12000 / wpm
    const speed = 12000 / wpm;

    let index = 0;
    // If text update is just an append (common in transcription), we might want to start from current length
    // But for simplicity, if text changes significantly, we reset or we just let it catch up.
    // To handle "updates" to the same segment properly without re-streaming the whole thing:
    if (text.startsWith(displayedText) && displayedText !== '') {
        index = displayedText.length;
    } else {
        setDisplayedText('');
        index = 0;
    }

    const intervalId = setInterval(() => {
      if (index < text.length) {
        setDisplayedText((prev) => text.slice(0, index + 1));
        index++;
      } else {
        clearInterval(intervalId);
      }
    }, speed);

    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, wpm]);

  return <span>{displayedText}</span>;
};

export function Transcription({ transcriptions, onClose }: TranscriptionProps) {
  const ulRef = React.useRef<HTMLUListElement>(null);
  // const data = useTranscriptions();
  // console.log("Transcription data",data);
  React.useEffect(() => {
    if (ulRef.current) {
      ulRef.current.scrollTo({ top: ulRef.current.scrollHeight });
    }
  }, [transcriptions]);

  return (
    <>
      {/* Header with close button - matches Chat component */}
      <div className="lk-chat-header">
        Transcription
        <button className="lk-close-button" onClick={onClose}>
          ✕
        </button>
      </div>

      {/* Scrollable transcript list - matches Chat component */}
      <ul className="lk-list lk-chat-messages" ref={ulRef}>
        {transcriptions.map((transcript, idx) => (
          <li key={idx} className="lk-chat-entry">
            <div className="lk-meta-data">
              <span className="lk-participant-name">
                {transcript.speaker === 'candidate' ? 'You' : 'Interviewer'}
              </span>
              <span className="lk-timestamp">
                {new Date(transcript.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="lk-message-body">
              <StreamingText text={transcript.text} />
            </div>
          </li>
        ))}
      </ul>

      {/* No input footer - transcription is read-only */}
    </>
  );
}