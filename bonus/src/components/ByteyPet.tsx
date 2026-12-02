import React, { useState } from 'react';
import { EASTER_EGGS, PET_QUOTES } from '../data/lore';
import type { EasterEggId, PetMood } from '../types/os';
import { soundEngine } from '../audio/soundEngine';

interface ByteyPetProps {
  message: string;
  mood: PetMood;
  isDancing: boolean;
  isPanicking: boolean;
  unlockedEggs: EasterEggId[];
  onChangeMessage: (msg: string) => void;
  onCycleMood: () => void;
}

export const ByteyPet: React.FC<ByteyPetProps> = ({
  message,
  mood,
  isDancing,
  isPanicking,
  unlockedEggs,
  onChangeMessage,
  onCycleMood,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [hearts, setHearts] = useState<number>(0);

  const handleTalk = () => {
    soundEngine.playPetChirp();
    const pool = PET_QUOTES[mood];
    const next = pool[Math.floor(Math.random() * pool.length)];
    onChangeMessage(next);
  };

  const handleFeed = () => {
    soundEngine.playPetChirp();
    setHearts((h) => h + 1);
    onChangeMessage('NOM NOM NOM 💾 Delicious 1.44MB floppy wafer! My transistors feel invincible!');
  };

  const handleHint = () => {
    soundEngine.playPetChirp();
    const remaining = EASTER_EGGS.filter((egg) => !unlockedEggs.includes(egg.id));
    if (remaining.length === 0) {
      onChangeMessage('WHOA! You found ALL 7/7 GlitchOS secrets!! Certified +1 Bonus Legend! 🏆✨');
      return;
    }
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    onChangeMessage(`🕵️ SECRET HINT (${unlockedEggs.length}/7 found): ${pick.hint}`);
  };

  if (collapsed) {
    return (
      <button
        type="button"
        className="bytey-pill"
        onClick={() => {
          soundEngine.playPetChirp();
          setCollapsed(false);
        }}
        title="Summon Bytey Assistant"
      >
        📎 Bytey {isDancing ? '🎵' : isPanicking ? '😱' : '👀'}
      </button>
    );
  }

  return (
    <aside className={`bytey-widget ${isDancing ? 'bytey-dancing' : ''} ${isPanicking ? 'bytey-panicking' : ''}`}>
      <div className="bytey-bubble">
        <div className="bytey-bubble-header">
          <span className="bytey-name">
            📎 Bytey v0.99 <span className="bytey-mood-badge">{mood.toUpperCase()}</span>
          </span>
          <button
            type="button"
            className="bytey-hide-btn"
            onClick={() => setCollapsed(true)}
            title="Minimize Bytey"
          >
            –
          </button>
        </div>
        <p className="bytey-text">{message}</p>
        <div className="bytey-actions">
          <button type="button" onClick={handleTalk} title="Chat with Bytey">
            💬 Chat
          </button>
          <button type="button" onClick={handleHint} title="Get Easter Egg clue">
            🔍 Hint
          </button>
          <button type="button" onClick={handleFeed} title="Feed a floppy disk">
            💾 Feed
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onCycleMood();
            }}
            title="Switch Bytey's personality"
          >
            🎭 Mood
          </button>
        </div>
      </div>

      <div className="bytey-avatar-wrap" onClick={handleTalk} title="Click Bytey!">
        {hearts > 0 && (
          <span key={hearts} className="bytey-heart-pop">
            💚 💾 ✨
          </span>
        )}
        <svg viewBox="0 0 96 96" className="bytey-svg" aria-label="Bytey the Cyber Ghost Clip">
          <defs>
            <linearGradient id="byteyGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00f5d4" />
              <stop offset="50%" stopColor="#9b5de5" />
              <stop offset="100%" stopColor="#f15bb5" />
            </linearGradient>
          </defs>
          {/* Floating Cyber Ghost + Paperclip Antenna */}
          <path
            d="M48 8 C38 8 34 15 34 20 L34 26"
            stroke="#00f5d4"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="48" cy="8" r="4" fill="#ff2a85" />
          <path
            d="M20 46 C20 24 76 24 76 46 L76 78 L66 70 L56 78 L48 70 L40 78 L30 70 L20 78 Z"
            fill="url(#byteyGrad)"
            stroke="#0b021d"
            strokeWidth="3.5"
          />
          {/* Expressive CRT Visor */}
          <rect x="27" y="36" width="42" height="22" rx="6" fill="#0d0221" stroke="#00f5d4" strokeWidth="2" />
          {isPanicking ? (
            <>
              <text x="33" y="52" fontSize="14" fill="#ff2a85" fontFamily="monospace" fontWeight="bold">
                X
              </text>
              <text x="53" y="52" fontSize="14" fill="#ff2a85" fontFamily="monospace" fontWeight="bold">
                O
              </text>
            </>
          ) : isDancing ? (
            <>
              <text x="32" y="52" fontSize="13" fill="#00f5d4" fontFamily="monospace" fontWeight="bold">
                ^
              </text>
              <text x="54" y="52" fontSize="13" fill="#00f5d4" fontFamily="monospace" fontWeight="bold">
                ^
              </text>
            </>
          ) : (
            <>
              <circle cx="38" cy="47" r="4.5" fill="#00f5d4" />
              <circle cx="58" cy="47" r="4.5" fill="#00f5d4" />
              <circle cx="39.5" cy="45.5" r="1.5" fill="#ffffff" />
              <circle cx="59.5" cy="45.5" r="1.5" fill="#ffffff" />
            </>
          )}
          {/* Pixel Mouth */}
          <path
            d={isPanicking ? 'M41 65 Q48 59 55 65' : 'M40 63 Q48 69 56 63'}
            stroke="#0b021d"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </aside>
  );
};
