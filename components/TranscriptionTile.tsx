import React from 'react';
import { createPortal } from 'react-dom';

export interface Transcription {
  speaker: 'candidate' | 'interviewer';
  text: string;
  timestamp: string;
  isFinal: boolean;
}

export function TranscriptionTile({ transcriptions }: { transcriptions: Transcription[] }) {
  console.log('Transcriptions:', transcriptions);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcriptions]);

  if (transcriptions.length === 0 || !mounted || typeof window === 'undefined') {
    return null;
  }

  const content = (
    <div 
      className="w-96 max-h-[32rem] bg-black/95 backdrop-blur-lg rounded-xl shadow-2xl border border-white/20 overflow-hidden pointer-events-auto"
      style={{
        position: 'fixed',
        right: '1rem',
        bottom: '5rem',
        zIndex: 99999,
      }}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/20 bg-gradient-to-r from-blue-600/30 to-purple-600/30">
        <h3 className="text-white font-semibold text-sm flex items-center gap-2">
          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
          Live Transcription
          <span className="ml-auto text-xs text-white/60">{transcriptions.length}</span>
        </h3>
      </div>
      
      {/* Transcriptions */}
      <div 
        ref={scrollRef} 
        className="p-4 max-h-[28rem] overflow-y-auto space-y-3"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(255,255,255,0.3) transparent'
        }}
      >
        {transcriptions.map((t, idx) => (
          <div
            key={idx}
            className={`text-sm transition-all duration-200 ${
              t.speaker === 'interviewer'
                ? 'text-blue-200 bg-blue-950/50 border-l-4 border-blue-400'
                : 'text-green-200 bg-green-950/50 border-l-4 border-green-400'
            } px-4 py-3 rounded-lg shadow-lg ${
              !t.isFinal ? 'opacity-60 italic' : 'opacity-100'
            }`}
          >
            {/* Speaker Label */}
            <div className="font-semibold text-xs mb-2 flex items-center gap-2 opacity-80">
              <span className="text-base">
                {t.speaker === 'interviewer' ? '🤖' : '👤'}
              </span>
              <span className="text-white">
                {t.speaker === 'interviewer' ? 'AI Interviewer' : 'You'}
              </span>
              {!t.isFinal && (
                <span className="ml-auto text-[10px] bg-yellow-500/20 text-yellow-300 px-2 py-0.5 rounded-full">
                  Interim
                </span>
              )}
            </div>
            
            {/* Text */}
            <div className="leading-relaxed text-white font-medium">
              {t.text}
            </div>
            
            {/* Timestamp */}
            <div className="text-xs opacity-50 mt-2 text-white/60">
              {new Date(t.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}