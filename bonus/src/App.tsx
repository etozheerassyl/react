import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { BeatWaveApp } from './apps/BeatWaveApp';
import { BonusExeApp } from './apps/BonusExeApp';
import { ExplorerApp } from './apps/ExplorerApp';
import { MinesweeperApp } from './apps/MinesweeperApp';
import { PixelgeistApp } from './apps/PixelgeistApp';
import { MeltdownApp, TrophiesApp, WelcomeApp } from './apps/SystemApps';
import { TerminalApp } from './apps/TerminalApp';
import { soundEngine } from './audio/soundEngine';
import { BootScreen } from './components/BootScreen';
import { ByteyPet } from './components/ByteyPet';
import { OSWindow, type PhysicsBodySnapshot } from './components/OSWindow';
import { Taskbar } from './components/Taskbar';
import { EASTER_EGGS } from './data/lore';
import type { AppId, EasterEgg, EasterEggId, PetMood, ThemeId, WindowState } from './types/os';

interface PhysicsBody {
  id: AppId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  w: number;
  h: number;
  grabbed: boolean;
}

const INITIAL_WINDOWS: WindowState[] = [
  {
    id: 'welcome',
    title: 'Welcome_to_GlitchOS_99.exe',
    icon: '💿',
    isOpen: true,
    isMinimized: false,
    isMaximized: false,
    x: 130,
    y: 44,
    width: 560,
    height: 400,
    minWidth: 320,
    minHeight: 300,
    zIndex: 10,
  },
  {
    id: 'beatmaker',
    title: 'BeatWave_99_Synth.exe',
    icon: '🎹',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 170,
    y: 58,
    width: 650,
    height: 420,
    minWidth: 340,
    minHeight: 340,
    zIndex: 9,
  },
  {
    id: 'paint',
    title: 'Pixelgeist_Studio.exe',
    icon: '🎨',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 205,
    y: 48,
    width: 610,
    height: 470,
    minWidth: 330,
    minHeight: 370,
    zIndex: 8,
  },
  {
    id: 'minesweeper',
    title: 'PlotTwist_Sweeper.exe',
    icon: '💣',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 260,
    y: 66,
    width: 410,
    height: 455,
    minWidth: 310,
    minHeight: 390,
    zIndex: 7,
  },
  {
    id: 'terminal',
    title: 'GHOST.SH — Haunted Prompt',
    icon: '💻',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 190,
    y: 74,
    width: 590,
    height: 395,
    minWidth: 320,
    minHeight: 290,
    zIndex: 6,
  },
  {
    id: 'explorer',
    title: 'C:\\SECRETS — File Explorer',
    icon: '📁',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 155,
    y: 62,
    width: 600,
    height: 450,
    minWidth: 330,
    minHeight: 340,
    zIndex: 5,
  },
  {
    id: 'bonus_exe',
    title: 'PROFESSOR_BONUS.EXE',
    icon: '🌟',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 240,
    y: 82,
    width: 500,
    height: 390,
    minWidth: 320,
    minHeight: 330,
    zIndex: 11,
  },
  {
    id: 'trophies',
    title: 'Secrets_&_Trophies.exe',
    icon: '🏆',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 225,
    y: 56,
    width: 520,
    height: 440,
    minWidth: 320,
    minHeight: 320,
    zIndex: 4,
  },
  {
    id: 'meltdown',
    title: 'DO_NOT_PRESS.EXE',
    icon: '☢️',
    isOpen: false,
    isMinimized: false,
    isMaximized: false,
    x: 270,
    y: 90,
    width: 460,
    height: 350,
    minWidth: 310,
    minHeight: 290,
    zIndex: 12,
  },
];

const DESKTOP_ICONS: { id: AppId; label: string; icon: string; danger?: boolean }[] = [
  { id: 'welcome', label: 'Welcome.exe', icon: '💿' },
  { id: 'beatmaker', label: 'BeatWave 99', icon: '🎹' },
  { id: 'paint', label: 'Pixelgeist Art', icon: '🎨' },
  { id: 'minesweeper', label: 'Plot Sweeper', icon: '💣' },
  { id: 'terminal', label: 'GHOST.SH', icon: '💻' },
  { id: 'explorer', label: 'C:\\SECRETS', icon: '📁' },
  { id: 'bonus_exe', label: '+1_Bonus.exe', icon: '🌟' },
  { id: 'meltdown', label: 'DO NOT PRESS', icon: '☢️', danger: true },
];

const KONAMI_SEQ = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
  'b',
  'a',
];

export function App() {
  const [booted, setBooted] = useState(false);
  const [windows, setWindows] = useState<WindowState[]>(INITIAL_WINDOWS);
  const [activeWindowId, setActiveWindowId] = useState<AppId | null>('welcome');
  const topZRef = useRef(20);

  const [crtEnabled, setCrtEnabled] = useState(true);
  const [muted, setMuted] = useState(false);
  const [theme, setTheme] = useState<ThemeId>('vapor99');
  const [customWallpaper, setCustomWallpaper] = useState<string | null>(null);
  const [screenGlitch, setScreenGlitch] = useState(false);

  // Pet & Easter Eggs
  const [petMessage, setPetMessage] = useState(
    "Welcome to GlitchOS 99! Open BeatWave 99 to drop a synth loop, snoop in C:\\SECRETS, or click 'Hint' for hidden trophies!"
  );
  const [petMood, setPetMood] = useState<PetMood>('snarky');
  const [isBeatPlaying, setIsBeatPlaying] = useState(false);
  const [unlockedEggs, setUnlockedEggs] = useState<EasterEggId[]>([]);
  const [toastEgg, setToastEgg] = useState<EasterEgg | null>(null);
  const [y2kTriggered, setY2kTriggered] = useState(false);

  // Gravity Meltdown Physics
  const [meltdownActive, setMeltdownActive] = useState(false);
  const physicsBodiesRef = useRef<Map<AppId, PhysicsBody>>(new Map());
  const [physicsRenderMap, setPhysicsRenderMap] = useState<Record<string, PhysicsBodySnapshot>>({});

  const triggerGlitchBurst = useCallback(() => {
    setScreenGlitch(true);
    setTimeout(() => setScreenGlitch(false), 520);
  }, []);

  const unlockEgg = useCallback((eggId: EasterEggId) => {
    setUnlockedEggs((prev) => {
      if (prev.includes(eggId)) return prev;
      const found = EASTER_EGGS.find((e) => e.id === eggId) || null;
      soundEngine.playAchievement();
      confetti({
        particleCount: 70,
        spread: 68,
        origin: { y: 0.75 },
      });
      if (found) {
        setToastEgg(found);
        setPetMessage(`🏆 SECRET UNLOCKED: "${found.title}"! (${prev.length + 1}/7 discovered!)`);
        setTimeout(() => {
          setToastEgg((curr) => (curr?.id === found.id ? null : curr));
        }, 4200);
      }
      if (eggId === 'konami_overdrive') {
        setTheme('overdrive');
      }
      return [...prev, eggId];
    });
  }, []);

  // Konami Code global listener
  useEffect(() => {
    let idx = 0;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === KONAMI_SEQ[idx]) {
        idx++;
        if (idx === KONAMI_SEQ.length) {
          idx = 0;
          triggerGlitchBurst();
          unlockEgg('konami_overdrive');
        }
      } else {
        idx = key === KONAMI_SEQ[0] ? 1 : 0;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [triggerGlitchBurst, unlockEgg]);

  const focusWindow = useCallback((id: AppId) => {
    topZRef.current += 1;
    const z = topZRef.current;
    setActiveWindowId(id);
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, zIndex: z } : w)));
  }, []);

  const launchApp = useCallback(
    (id: AppId) => {
      topZRef.current += 1;
      const z = topZRef.current;
      setActiveWindowId(id);

      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          const maxX = Math.max(20, window.innerWidth - w.width - 24);
          const maxY = Math.max(20, window.innerHeight - w.height - 70);
          const clampedX = Math.min(w.x, maxX);
          const clampedY = Math.min(w.y, maxY);
          return {
            ...w,
            isOpen: true,
            isMinimized: false,
            x: Math.max(12, clampedX),
            y: Math.max(12, clampedY),
            zIndex: z,
          };
        })
      );

      // Bytey contextual reactions!
      if (id === 'meltdown') {
        setPetMessage("WAIT A SECOND. Put DO_NOT_PRESS.EXE down!! My virtual tea mug isn't glued down!");
      } else if (id === 'beatmaker') {
        setPetMessage('Ooh, BeatWave 99! Hit PLAY SYNTH and watch my ghost pixels groove! 🎹✨');
      } else if (id === 'paint') {
        setPetMessage('Pixelgeist Studio! Try the 4-way Kaleidoscope brush and click "Set as OS Wallpaper"!');
      } else if (id === 'explorer') {
        setPetMessage("Hey! Stay out of BYTIES_DIARY_DO_NOT_READ.TXT in C:\\SECRETS! 😳");
      } else if (id === 'bonus_exe') {
        setPetMessage('Aha! PROFESSOR_BONUS.EXE! Try hovering over the "+0 Basic" button... I dare you.');
      }
    },
    []
  );

  const closeWindow = useCallback((id: AppId) => {
    physicsBodiesRef.current.delete(id);
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, isOpen: false } : w)));
  }, []);

  const minimizeWindow = useCallback((id: AppId) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w)));
  }, []);

  const toggleMaximizeWindow = useCallback((id: AppId) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMaximized: !w.isMaximized } : w))
    );
  }, []);

  const moveWindow = useCallback((id: AppId, x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }, []);

  const resizeWindow = useCallback((id: AppId, width: number, height: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, width, height } : w)));
  }, []);

  const handleToggleWindowTab = useCallback(
    (id: AppId) => {
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          if (w.isMinimized) {
            topZRef.current += 1;
            setActiveWindowId(id);
            return { ...w, isMinimized: false, zIndex: topZRef.current };
          }
          if (activeWindowId === id) {
            return { ...w, isMinimized: true };
          }
          topZRef.current += 1;
          setActiveWindowId(id);
          return { ...w, zIndex: topZRef.current };
        })
      );
    },
    [activeWindowId]
  );

  // ===== 2D RIGID-BODY WINDOW MELTDOWN ENGINE =====
  const triggerMeltdown = useCallback(() => {
    triggerGlitchBurst();
    unlockEgg('gravity_rebel');
    setPetMessage('😱 AHHHHH!! NEWTONIAN GRAVITY IN MY DESKTOP!! Grab any titlebar to THROW windows!!');

    // Ensure at least 3 windows are visible so meltdown looks awesome!
    setWindows((prev) => {
      const openVisible = prev.filter((w) => w.isOpen && !w.isMinimized);
      let updated = prev.map((w) => ({ ...w, isMaximized: false }));
      if (openVisible.length < 3) {
        updated = updated.map((w) =>
          w.id === 'welcome' || w.id === 'minesweeper' || w.id === 'meltdown'
            ? { ...w, isOpen: true, isMinimized: false }
            : w
        );
      }

      const map = new Map<AppId, PhysicsBody>();
      updated
        .filter((w) => w.isOpen && !w.isMinimized)
        .forEach((w, i) => {
          const bw = Math.min(w.width, window.innerWidth - 24);
          const bh = Math.min(w.height, window.innerHeight - 96);
          map.set(w.id, {
            id: w.id,
            x: Math.max(10, Math.min(window.innerWidth - bw - 10, w.x + i * 12)),
            y: Math.max(8, Math.min(180, w.y)),
            vx: (Math.random() - 0.5) * 520,
            vy: -180 - Math.random() * 220,
            angle: (Math.random() - 0.5) * 0.16,
            vAngle: (Math.random() - 0.5) * 1.4,
            w: bw,
            h: bh,
            grabbed: false,
          });
        });

      physicsBodiesRef.current = map;
      return updated;
    });

    setMeltdownActive(true);
  }, [triggerGlitchBurst, unlockEgg]);

  const triggerShockwave = useCallback(() => {
    soundEngine.playExplosion();
    triggerGlitchBurst();
    physicsBodiesRef.current.forEach((body) => {
      body.vy = -650 - Math.random() * 380;
      body.vx = (Math.random() - 0.5) * 900;
      body.vAngle = (Math.random() - 0.5) * 3.5;
    });
  }, [triggerGlitchBurst]);

  const restoreGravity = useCallback(() => {
    soundEngine.playBootChime();
    setMeltdownActive(false);
    physicsBodiesRef.current.clear();
    setPhysicsRenderMap({});
    setPetMessage('😮‍💨 Phew! Spacetime stabilized! Everything snapped right back where it belongs.');
  }, []);

  // Sync newly opened windows into physics world if meltdown is already running
  useEffect(() => {
    if (!meltdownActive) return;
    windows.forEach((w) => {
      if (w.isOpen && !w.isMinimized && !physicsBodiesRef.current.has(w.id)) {
        const bw = Math.min(w.width, window.innerWidth - 24);
        const bh = Math.min(w.height, window.innerHeight - 96);
        physicsBodiesRef.current.set(w.id, {
          id: w.id,
          x: Math.max(12, Math.min(window.innerWidth - bw - 12, w.x)),
          y: 20,
          vx: (Math.random() - 0.5) * 380,
          vy: -120,
          angle: (Math.random() - 0.5) * 0.15,
          vAngle: (Math.random() - 0.5) * 1.2,
          w: bw,
          h: bh,
          grabbed: false,
        });
      }
    });
  }, [windows, meltdownActive]);

  // Physics RAF simulation loop
  useEffect(() => {
    if (!meltdownActive) return;
    let raf = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      const floorY = window.innerHeight - 48;
      const wallRight = window.innerWidth;
      const gravity = 1280;
      const restitution = 0.62;

      const bodies = Array.from(physicsBodiesRef.current.values());

      for (const b of bodies) {
        if (b.grabbed) continue;

        b.vy += gravity * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.vAngle * dt;

        // Soft rotational damping & tilt limit so apps stay playable!
        b.vAngle *= 0.96;
        if (b.angle > 0.35) {
          b.angle = 0.35;
          b.vAngle *= -0.5;
        } else if (b.angle < -0.35) {
          b.angle = -0.35;
          b.vAngle *= -0.5;
        }

        // Floor collision
        if (b.y + b.h > floorY) {
          b.y = floorY - b.h;
          if (Math.abs(b.vy) > 135) {
            soundEngine.playBounce(Math.min(1, Math.abs(b.vy) / 900));
          }
          b.vy = -b.vy * restitution;
          b.vx *= 0.92;
          b.vAngle += (b.vx / 900) * 0.2;
          if (Math.abs(b.vy) < 35) b.vy = 0;
        }

        // Ceiling
        if (b.y < 0) {
          b.y = 0;
          b.vy = Math.abs(b.vy) * 0.6;
        }

        // Left / Right walls
        if (b.x < 0) {
          b.x = 0;
          b.vx = Math.abs(b.vx) * restitution;
          b.vAngle = -b.vAngle * 0.7;
        } else if (b.x + b.w > wallRight) {
          b.x = Math.max(0, wallRight - b.w);
          b.vx = -Math.abs(b.vx) * restitution;
          b.vAngle = -b.vAngle * 0.7;
        }
      }

      // Gentle window-to-window jostle collisions
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const ax = a.x + a.w * 0.5;
          const ay = a.y + a.h * 0.5;
          const bx = b.x + b.w * 0.5;
          const by = b.y + b.h * 0.5;
          const overlapX = (a.w + b.w) * 0.42 - Math.abs(ax - bx);
          const overlapY = (a.h + b.h) * 0.42 - Math.abs(ay - by);
          if (overlapX > 0 && overlapY > 0) {
            if (overlapX < overlapY) {
              const sign = ax < bx ? -1 : 1;
              if (!a.grabbed) a.x += sign * overlapX * 0.5;
              if (!b.grabbed) b.x -= sign * overlapX * 0.5;
              const avgVx = (a.vx + b.vx) * 0.5;
              a.vx = avgVx + sign * 90;
              b.vx = avgVx - sign * 90;
            } else {
              const sign = ay < by ? -1 : 1;
              if (!a.grabbed) a.y += sign * overlapY * 0.5;
              if (!b.grabbed) b.y -= sign * overlapY * 0.5;
              const tempVy = a.vy;
              a.vy = b.vy * 0.75;
              b.vy = tempVy * 0.75;
            }
          }
        }
      }

      const nextSnap: Record<string, PhysicsBodySnapshot> = {};
      bodies.forEach((b) => {
        nextSnap[b.id] = { x: b.x, y: b.y, angle: b.angle };
      });
      setPhysicsRenderMap(nextSnap);

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [meltdownActive]);

  const handlePhysicsGrab = useCallback((id: AppId, startClientX: number, startClientY: number) => {
    const body = physicsBodiesRef.current.get(id);
    if (!body) return;
    body.grabbed = true;
    body.vx = 0;
    body.vy = 0;

    const offsetX = startClientX - body.x;
    const offsetY = startClientY - body.y;
    let prevX = startClientX;
    let prevY = startClientY;
    let prevT = performance.now();

    const onMove = (ev: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(0.008, (now - prevT) / 1000);
      body.vx = ((ev.clientX - prevX) / dt) * 0.65;
      body.vy = ((ev.clientY - prevY) / dt) * 0.65;
      body.x = ev.clientX - offsetX;
      body.y = ev.clientY - offsetY;
      body.vAngle = Math.max(-2.5, Math.min(2.5, body.vx / 450));
      prevX = ev.clientX;
      prevY = ev.clientY;
      prevT = now;
    };

    const onUp = () => {
      body.grabbed = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, []);

  const handleClickClock = () => {
    soundEngine.playGlitch();
    triggerGlitchBurst();
    setY2kTriggered((prev) => !prev);
    unlockEgg('y2k_clock');
    setPetMessage('🕰️ OH NO!! THE CLOCK HIT MIDNIGHT AND ROLLED BACK TO JANUARY 1, 1900!!');
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.playClick();
  };

  const handleCycleMood = () => {
    const order: PetMood[] = ['snarky', 'wholesome', 'cryptic'];
    const next = order[(order.indexOf(petMood) + 1) % order.length];
    setPetMood(next);
    setPetMessage(
      next === 'wholesome'
        ? '✨ Switched to WHOLESOME mode! You are genuinely crushing it today!'
        : next === 'cryptic'
        ? '👁️ Switched to CRYPTIC mode... The CRT phosphor remembers 1999.'
        : '😏 Switched back to SNARKY mode! Try not to delete System32.'
    );
  };

  const handleSetWallpaper = (dataUrl: string) => {
    soundEngine.playAchievement();
    setCustomWallpaper(dataUrl);
    unlockEgg('wallpaper_artist');
    setPetMessage('🎨 WHOA!! Look at the desktop background! You actually redecorated my home!');
  };

  const renderAppContent = (id: AppId) => {
    switch (id) {
      case 'welcome':
        return <WelcomeApp unlockedCount={unlockedEggs.length} onLaunchApp={launchApp} />;
      case 'beatmaker':
        return (
          <BeatWaveApp
            onPlayStateChange={setIsBeatPlaying}
            onUnlockDjEgg={() => unlockEgg('dj_poltergeist')}
          />
        );
      case 'paint':
        return <PixelgeistApp onSetWallpaper={handleSetWallpaper} />;
      case 'minesweeper':
        return <MinesweeperApp />;
      case 'terminal':
        return (
          <TerminalApp
            unlockedCount={unlockedEggs.length}
            onUnlockEgg={unlockEgg}
            onLaunchApp={launchApp}
          />
        );
      case 'explorer':
        return <ExplorerApp onLaunchApp={launchApp} />;
      case 'bonus_exe':
        return (
          <BonusExeApp
            claimed={unlockedEggs.includes('bonus_claimed')}
            onClaimBonus={() => unlockEgg('bonus_claimed')}
          />
        );
      case 'trophies':
        return <TrophiesApp unlockedEggs={unlockedEggs} />;
      case 'meltdown':
        return (
          <MeltdownApp
            meltdownActive={meltdownActive}
            onTriggerMeltdown={triggerMeltdown}
            onShockwave={triggerShockwave}
            onRestoreGravity={restoreGravity}
          />
        );
    }
  };

  if (!booted) {
    return <BootScreen onComplete={() => setBooted(true)} />;
  }

  return (
    <main
      className={`os-desktop theme-${theme} ${crtEnabled ? 'crt-on' : ''} ${
        screenGlitch ? 'glitch-shake' : ''
      }`}
      style={
        customWallpaper
          ? {
              backgroundImage: `url(${customWallpaper})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      {/* Synthwave Horizon Background Elements when no custom wallpaper is set */}
      {!customWallpaper && (
        <div className="wallpaper-decor" aria-hidden="true">
          <div className="vapor-sun" />
          <div className="vapor-grid" />
          <div className="desktop-watermark">GLITCHOS 99</div>
        </div>
      )}

      {/* Reset Custom Wallpaper pill if user painted one */}
      {customWallpaper && (
        <button
          type="button"
          className="reset-wallpaper-pill"
          onClick={() => {
            soundEngine.playClick();
            setCustomWallpaper(null);
          }}
        >
          🌆 Reset Default Wallpaper
        </button>
      )}

      {/* Emergency Floating Meltdown HUD so user can always restore gravity */}
      {meltdownActive && (
        <div className="meltdown-floating-bar">
          <span>☢️ GRAVITY MELTDOWN! Drag &amp; throw windows!</span>
          <button type="button" onClick={triggerShockwave}>
            💥 Bounce All
          </button>
          <button type="button" className="restore-pill-btn" onClick={restoreGravity}>
            🧲 Restore OS
          </button>
        </div>
      )}

      {/* Secret Unlocked Toast Banner */}
      {toastEgg && (
        <div className="achievement-toast" role="status">
          <span className="achievement-toast-icon">{toastEgg.icon}</span>
          <div>
            <div className="achievement-toast-label">SECRET UNLOCKED!</div>
            <strong>{toastEgg.title}</strong>
          </div>
        </div>
      )}

      {/* Desktop Shortcut Icons */}
      <section className="desktop-icons-grid" aria-label="Desktop Shortcuts">
        {DESKTOP_ICONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`desktop-icon-btn ${item.danger ? 'desktop-icon-danger' : ''}`}
            onClick={() => {
              soundEngine.playWindowOpen();
              launchApp(item.id);
            }}
          >
            <span className="desktop-icon-glyph">{item.icon}</span>
            <span className="desktop-icon-label">{item.label}</span>
          </button>
        ))}
      </section>

      {/* Active Windows Layer */}
      {windows.map((win) => (
        <OSWindow
          key={win.id}
          win={win}
          isActive={activeWindowId === win.id}
          physicsSnap={meltdownActive ? physicsRenderMap[win.id] : undefined}
          onFocus={focusWindow}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onToggleMaximize={toggleMaximizeWindow}
          onMove={moveWindow}
          onResize={resizeWindow}
          onPhysicsGrab={handlePhysicsGrab}
        >
          {renderAppContent(win.id)}
        </OSWindow>
      ))}

      {/* Sentient Sarcastic Desktop Pet */}
      <ByteyPet
        message={petMessage}
        mood={petMood}
        isDancing={isBeatPlaying}
        isPanicking={meltdownActive}
        unlockedEggs={unlockedEggs}
        onChangeMessage={setPetMessage}
        onCycleMood={handleCycleMood}
      />

      {/* Retro Taskbar & Start Menu */}
      <Taskbar
        windows={windows}
        activeWindowId={activeWindowId}
        crtEnabled={crtEnabled}
        muted={muted}
        theme={theme}
        overdriveUnlocked={unlockedEggs.includes('konami_overdrive')}
        y2kTriggered={y2kTriggered}
        unlockedCount={unlockedEggs.length}
        totalEggs={EASTER_EGGS.length}
        onLaunchApp={launchApp}
        onToggleWindowTab={handleToggleWindowTab}
        onToggleCrt={() => setCrtEnabled((c) => !c)}
        onToggleMute={handleToggleMute}
        onSelectTheme={setTheme}
        onClickClock={handleClickClock}
        onReboot={() => {
          restoreGravity();
          setBooted(false);
        }}
      />
    </main>
  );
}

export default App;
