import React, { useState } from 'react';
import type { AppId, ThemeId, WindowState } from '../types/os';
import { soundEngine } from '../audio/soundEngine';

interface TaskbarProps {
  windows: WindowState[];
  activeWindowId: AppId | null;
  crtEnabled: boolean;
  muted: boolean;
  theme: ThemeId;
  overdriveUnlocked: boolean;
  y2kTriggered: boolean;
  unlockedCount: number;
  totalEggs: number;
  onLaunchApp: (id: AppId) => void;
  onToggleWindowTab: (id: AppId) => void;
  onToggleCrt: () => void;
  onToggleMute: () => void;
  onSelectTheme: (theme: ThemeId) => void;
  onClickClock: () => void;
  onReboot: () => void;
}

const START_MENU_ITEMS: { id: AppId; label: string; sub: string; icon: string }[] = [
  { id: 'welcome', label: 'Welcome Guide', sub: 'OS Tour & Controls', icon: '💿' },
  { id: 'beatmaker', label: 'BeatWave 99', sub: '16-Step Chiptune Synth', icon: '🎹' },
  { id: 'paint', label: 'Pixelgeist Studio', sub: 'Kaleidoscope Glitch Art', icon: '🎨' },
  { id: 'minesweeper', label: 'Plot-Twist Sweeper', sub: 'Haunted Minesweeper', icon: '💣' },
  { id: 'terminal', label: 'GHOST.SH Terminal', sub: 'Cyber Shell & Matrix', icon: '💻' },
  { id: 'explorer', label: 'C:\\SECRETS Explorer', sub: 'Classified Lore Files', icon: '📁' },
  { id: 'trophies', label: 'Secrets & Trophies', sub: 'Easter Egg Tracker', icon: '🏆' },
  { id: 'meltdown', label: 'DO_NOT_PRESS.EXE', sub: 'Gravity Meltdown Hazard', icon: '☢️' },
];

export const Taskbar: React.FC<TaskbarProps> = ({
  windows,
  activeWindowId,
  crtEnabled,
  muted,
  theme,
  overdriveUnlocked,
  y2kTriggered,
  unlockedCount,
  totalEggs,
  onLaunchApp,
  onToggleWindowTab,
  onToggleCrt,
  onToggleMute,
  onSelectTheme,
  onClickClock,
  onReboot,
}) => {
  const [startOpen, setStartOpen] = useState(false);

  const openWindows = windows.filter((w) => w.isOpen);

  return (
    <>
      {startOpen && (
        <div className="start-backdrop" onClick={() => setStartOpen(false)} />
      )}

      {startOpen && (
        <nav className="start-menu" aria-label="Start Menu">
          <div className="start-sidebar">
            <span className="start-sidebar-text">
              GLITCH<strong>OS</strong> 99
            </span>
          </div>

          <div className="start-content">
            <div className="start-section-label">APPLICATIONS</div>
            {START_MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`start-item ${item.id === 'meltdown' ? 'start-item-danger' : ''}`}
                onClick={() => {
                  soundEngine.playWindowOpen();
                  onLaunchApp(item.id);
                  setStartOpen(false);
                }}
              >
                <span className="start-item-icon">{item.icon}</span>
                <span className="start-item-info">
                  <strong>{item.label}</strong>
                  <small>{item.sub}</small>
                </span>
              </button>
            ))}

            <div className="start-divider" />
            <div className="start-section-label">DESKTOP THEME</div>
            <div className="start-themes">
              <button
                type="button"
                className={theme === 'vapor99' ? 'theme-chip active' : 'theme-chip'}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectTheme('vapor99');
                }}
              >
                🌆 Vapor 99
              </button>
              <button
                type="button"
                className={theme === 'cyber_matrix' ? 'theme-chip active' : 'theme-chip'}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectTheme('cyber_matrix');
                }}
              >
                🟢 Matrix
              </button>
              <button
                type="button"
                className={theme === 'sunset_bliss' ? 'theme-chip active' : 'theme-chip'}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectTheme('sunset_bliss');
                }}
              >
                🌅 Y2K Bliss
              </button>
              {overdriveUnlocked && (
                <button
                  type="button"
                  className={theme === 'overdrive' ? 'theme-chip active' : 'theme-chip'}
                  onClick={() => {
                    soundEngine.playClick();
                    onSelectTheme('overdrive');
                  }}
                >
                  👾 Overdrive
                </button>
              )}
            </div>

            <div className="start-divider" />
            <button
              type="button"
              className="start-reboot-btn"
              onClick={() => {
                soundEngine.playClick();
                setStartOpen(false);
                onReboot();
              }}
            >
              🔌 Reboot Haunted BIOS...
            </button>
          </div>
        </nav>
      )}

      <footer className="os-taskbar">
        <button
          type="button"
          className={`start-btn ${startOpen ? 'start-btn-pressed' : ''}`}
          onClick={() => {
            soundEngine.playClick();
            setStartOpen((prev) => !prev);
          }}
        >
          <span className="start-btn-logo">👻</span>
          <span>Start</span>
        </button>

        <div className="taskbar-divider" />

        <div className="taskbar-tabs">
          {openWindows.map((win) => {
            const isSelected = activeWindowId === win.id && !win.isMinimized;
            return (
              <button
                key={win.id}
                type="button"
                className={`taskbar-tab ${isSelected ? 'taskbar-tab-active' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  onToggleWindowTab(win.id);
                }}
                title={win.title}
              >
                <span>{win.icon}</span>
                <span className="taskbar-tab-label">{win.title}</span>
              </button>
            );
          })}
        </div>

        <div className="taskbar-tray">
          <button
            type="button"
            className="tray-pill tray-trophies"
            onClick={() => {
              soundEngine.playWindowOpen();
              onLaunchApp('trophies');
            }}
            title="View Secrets & Easter Eggs Found"
          >
            🏆 {unlockedCount}/{totalEggs}
          </button>

          <button
            type="button"
            className={`tray-icon-btn ${crtEnabled ? 'tray-btn-on' : ''}`}
            onClick={() => {
              soundEngine.playClick();
              onToggleCrt();
            }}
            title="Toggle CRT Scanlines Filter"
          >
            📺
          </button>

          <button
            type="button"
            className={`tray-icon-btn ${!muted ? 'tray-btn-on' : ''}`}
            onClick={onToggleMute}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          <button
            type="button"
            className={`tray-clock ${y2kTriggered ? 'tray-clock-glitched' : ''}`}
            onClick={onClickClock}
            title="Click to test Y2K midnight rollover!"
          >
            {y2kTriggered ? '12:00 AM 1900?!' : '11:59 PM 1999'}
          </button>
        </div>
      </footer>
    </>
  );
};
