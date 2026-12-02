import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface BootScreenProps {
  onComplete: () => void;
}

const BOOT_LOGS = [
  'GLITCH-BIOS (C) 1999 PARANORMAL MEGATRENDS, INC.',
  'CPU: Haunted Pentium III @ 666MHz [OVERCLOCKED]',
  'Mounting C:\\SECRETS ... [ENCRYPTED WITH VIBES]',
  'Calibrating Web Audio Chiptune Synthesizer ... OK',
  'Loading Sentient Assistant: BYTEY_V0.99.DLL ... UH OH',
  'Checking Y2K Compliance ... FAILED SUCCESSFULLY',
  'Initializing GlitchOS 99 Desktop Environment...',
];

export const BootScreen: React.FC<BootScreenProps> = ({ onComplete }) => {
  const [memKb, setMemKb] = useState(0);
  const [visibleLogs, setVisibleLogs] = useState<number>(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const memTimer = setInterval(() => {
      setMemKb((prev) => {
        if (prev >= 65536) {
          clearInterval(memTimer);
          return 65536;
        }
        return Math.min(65536, prev + 8192);
      });
    }, 65);

    const logTimer = setInterval(() => {
      setVisibleLogs((prev) => {
        if (prev >= BOOT_LOGS.length) {
          clearInterval(logTimer);
          setReady(true);
          return prev;
        }
        return prev + 1;
      });
    }, 240);

    return () => {
      clearInterval(memTimer);
      clearInterval(logTimer);
    };
  }, []);

  const handleLaunch = () => {
    soundEngine.playBootChime();
    onComplete();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        handleLaunch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="boot-screen" onClick={ready ? handleLaunch : undefined}>
      <div className="boot-crt-frame">
        <div className="boot-header">
          <div>
            <div className="boot-brand">⚡ GLITCH-BIOS v0.99-Y2K</div>
            <div className="boot-sub">Paranormal Plug &amp; Pray Utility — Dec 31, 1999</div>
          </div>
          <div className="boot-badge">
            <span className="boot-badge-icon">👻</span>
            <span>HAUNTED<br />INSIDE™</span>
          </div>
        </div>

        <div className="boot-mem">
          Memory Test : <span className="neon-cyan">{memKb}K OK</span> (64MB Haunted SDRAM)
        </div>

        <div className="boot-logs">
          {BOOT_LOGS.slice(0, visibleLogs).map((line, i) => (
            <div key={i} className="boot-log-line">
              <span className="boot-prompt">&gt;</span> {line}
            </div>
          ))}
          <div className="boot-cursor">_</div>
        </div>

        <div className="boot-progress-wrap">
          <div
            className="boot-progress-bar"
            style={{ width: `${Math.min(100, (visibleLogs / BOOT_LOGS.length) * 100)}%` }}
          />
        </div>

        <div className="boot-actions">
          <button type="button" className="boot-enter-btn" onClick={handleLaunch}>
            {ready ? '▶ ENTER GLITCHOS 99 (ENABLE AUDIO)' : '⏩ FAST BOOT INTO GLITCHOS 99'}
          </button>
          <div className="boot-tip">Press [ENTER] or Click anywhere once loaded • Sound Recommended 🔊</div>
        </div>
      </div>
    </div>
  );
};
