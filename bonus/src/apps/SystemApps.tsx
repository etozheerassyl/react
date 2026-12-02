import React, { useState } from 'react';
import { EASTER_EGGS } from '../data/lore';
import type { AppId, EasterEggId } from '../types/os';
import { soundEngine } from '../audio/soundEngine';

// ===== 1. WELCOME TOUR APP =====
interface WelcomeAppProps {
  unlockedCount: number;
  onLaunchApp: (id: AppId) => void;
}

export const WelcomeApp: React.FC<WelcomeAppProps> = ({ unlockedCount, onLaunchApp }) => {
  const quickCards: { id: AppId; icon: string; title: string; desc: string }[] = [
    {
      id: 'beatmaker',
      icon: '🎹',
      title: 'BeatWave 99 Synth',
      desc: 'Compose 16-step synthwave loops with live Web Audio oscilloscope.',
    },
    {
      id: 'paint',
      icon: '🎨',
      title: 'Pixelgeist Studio',
      desc: 'Paint 4-way neon kaleidoscopes & apply them as your OS wallpaper!',
    },
    {
      id: 'explorer',
      icon: '📁',
      title: 'C:\\SECRETS Lore',
      desc: 'Read cursed 1999 files & test PROFESSOR_BONUS.EXE.',
    },
    {
      id: 'meltdown',
      icon: '☢️',
      title: 'DO_NOT_PRESS.EXE',
      desc: 'Shatter desktop gravity & fling windows across the screen!',
    },
  ];

  return (
    <div className="welcome-app">
      <div className="welcome-hero">
        <div className="welcome-logo">👻</div>
        <div>
          <h2>Welcome to GlitchOS 99!</h2>
          <p>
            It’s <strong>11:59 PM on December 31, 1999</strong>. Your haunted desktop is alive with
            synthesizers, glitch art, cursed puzzles, and <strong>7 hidden secrets</strong> (
            {unlockedCount}/7 found).
          </p>
        </div>
      </div>

      <div className="welcome-grid">
        {quickCards.map((card) => (
          <button
            key={card.id}
            type="button"
            className="welcome-card"
            onClick={() => {
              soundEngine.playWindowOpen();
              onLaunchApp(card.id);
            }}
          >
            <span className="welcome-card-icon">{card.icon}</span>
            <div>
              <strong>{card.title}</strong>
              <p>{card.desc}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="welcome-footer">
        <span>✨ Drag, resize, minimize, or overlap any window!</span>
        <button
          type="button"
          className="retro-btn-sm"
          onClick={() => {
            soundEngine.playWindowOpen();
            onLaunchApp('trophies');
          }}
        >
          🏆 Secrets ({unlockedCount}/7)
        </button>
      </div>
    </div>
  );
};

// ===== 2. SECRETS & TROPHIES APP =====
interface TrophiesAppProps {
  unlockedEggs: EasterEggId[];
}

export const TrophiesApp: React.FC<TrophiesAppProps> = ({ unlockedEggs }) => {
  const pct = Math.round((unlockedEggs.length / EASTER_EGGS.length) * 100);

  return (
    <div className="trophies-app">
      <div className="trophies-header">
        <div>
          <h3>🏆 Haunted Secrets &amp; Easter Eggs</h3>
          <p>Explore GlitchOS 99 or ask Bytey for hints to unlock all 7 paranormal trophies!</p>
        </div>
        <div className="trophies-score">
          {unlockedEggs.length} / {EASTER_EGGS.length} ({pct}%)
        </div>
      </div>

      <div className="trophies-progress-track">
        <div className="trophies-progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="trophies-list">
        {EASTER_EGGS.map((egg) => {
          const isUnlocked = unlockedEggs.includes(egg.id);
          return (
            <div
              key={egg.id}
              className={`trophy-card ${isUnlocked ? 'trophy-unlocked' : 'trophy-locked'}`}
            >
              <div className="trophy-icon">{isUnlocked ? egg.icon : '🔒'}</div>
              <div className="trophy-body">
                <div className="trophy-title-row">
                  <strong>{egg.title}</strong>
                  <span className="trophy-badge">{isUnlocked ? 'UNLOCKED' : 'HIDDEN'}</span>
                </div>
                <p>{isUnlocked ? egg.unlockedText : `Clue: ${egg.hint}`}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ===== 3. DO_NOT_PRESS.EXE (GRAVITY MELTDOWN CONTROLLER) =====
interface MeltdownAppProps {
  meltdownActive: boolean;
  onTriggerMeltdown: () => void;
  onShockwave: () => void;
  onRestoreGravity: () => void;
}

export const MeltdownApp: React.FC<MeltdownAppProps> = ({
  meltdownActive,
  onTriggerMeltdown,
  onShockwave,
  onRestoreGravity,
}) => {
  const [switchA, setSwitchA] = useState(false);
  const [switchB, setSwitchB] = useState(false);

  const armed = switchA && switchB;

  return (
    <div className="meltdown-app">
      <div className="meltdown-hazard-stripes" />
      <div className="meltdown-content">
        <h3>☢️ KERNEL GRAVITY CONTAINMENT UNIT</h3>
        <p>
          WARNING: Disengaging both magnetic window locks will subject all open GlitchOS windows to
          real-time Newtonian gravity, wall collisions, and cursor throwing!
        </p>

        {!meltdownActive ? (
          <>
            <div className="meltdown-switches">
              <label className={`safety-switch ${switchA ? 'armed' : ''}`}>
                <input
                  type="checkbox"
                  checked={switchA}
                  onChange={(e) => {
                    soundEngine.playClick();
                    setSwitchA(e.target.checked);
                  }}
                />
                <span>Safety Lock #1 {switchA ? '[ARMED]' : '[SAFE]'}</span>
              </label>

              <label className={`safety-switch ${switchB ? 'armed' : ''}`}>
                <input
                  type="checkbox"
                  checked={switchB}
                  onChange={(e) => {
                    soundEngine.playClick();
                    setSwitchB(e.target.checked);
                  }}
                />
                <span>Safety Lock #2 {switchB ? '[ARMED]' : '[SAFE]'}</span>
              </label>
            </div>

            <button
              type="button"
              className={`big-red-btn ${armed ? 'armed' : 'locked'}`}
              disabled={!armed}
              onClick={() => {
                soundEngine.playExplosion();
                onTriggerMeltdown();
              }}
            >
              {armed ? '🚨 DO NOT PRESS!! 🚨' : '🔒 FLIP BOTH LOCKS FIRST'}
            </button>
          </>
        ) : (
          <div className="meltdown-live-controls">
            <div className="meltdown-alert-text">
              ⚠️ GRAVITY MELTDOWN ACTIVE! Grab &amp; fling any window titlebar!
            </div>
            <div className="meltdown-btn-row">
              <button type="button" className="retro-btn-accent" onClick={onShockwave}>
                💥 Anti-Gravity Shockwave!
              </button>
              <button type="button" className="retro-btn-restore" onClick={onRestoreGravity}>
                🧲 Restore Timeline (Fix OS)
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="meltdown-hazard-stripes" />
    </div>
  );
};
