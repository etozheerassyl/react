import React, { useEffect, useRef, useState } from 'react';
import type { AppId, EasterEggId } from '../types/os';
import { soundEngine } from '../audio/soundEngine';

interface TerminalAppProps {
  unlockedCount: number;
  onUnlockEgg: (id: EasterEggId) => void;
  onLaunchApp: (id: AppId) => void;
}

const FORTUNES = [
  '🔮 "A React app without a To-Do list brings 7 years of +1 Bonus luck."',
  '🔮 "Beware of giant red buttons wearing safety covers."',
  '🔮 "The spirit inside BeatWave 99 craves more cowbell and acid bass."',
  '🔮 "In an alternate timeline, Y2K turned every toaster into a Tamagotchi."',
];

const NEOFETCH_ART = `   .---.      guest@glitchos-99
  / o o \\     -----------------
 |   ^   |    OS: GlitchOS 99 (Haunted Build 1999.12.31)
 |  '~'  |    CPU: Pentium III Paranormal @ 666MHz
  \\~---~/     GPU: 3dfx Voodoo3 Ectoplasm Edition
   '~~~'      Audio: WebAudio Chiptune DSP v2.4
              Shell: GHOST.SH • Vibe Level: MAXIMUM`;

const QUICK_CMDS = ['help', 'neofetch', 'hack', 'matrix', 'fortune', 'konami', 'clear'];

export const TerminalApp: React.FC<TerminalAppProps> = ({
  unlockedCount,
  onUnlockEgg,
  onLaunchApp,
}) => {
  const [lines, setLines] = useState<string[]>([
    'GHOST.SH Haunted Command Interpreter [Version 0.99.1999]',
    '(C) Copyright 1999 Paranormal Megatrends. Type "help" or click a chip above!',
    '',
  ]);
  const [input, setInput] = useState('');
  const [matrixMode, setMatrixMode] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  useEffect(() => {
    if (!matrixMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = Math.floor(canvas.width / 14);
    const drops = Array(cols).fill(1);
    const glyphs = '01GLITCH99Y2K#$%&*@!?<>';

    const interval = setInterval(() => {
      ctx.fillStyle = 'rgba(4, 12, 8, 0.14)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#00ff88';
      ctx.font = '13px monospace';

      for (let i = 0; i < drops.length; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        ctx.fillText(ch, i * 14, drops[i] * 14);
        if (drops[i] * 14 > canvas.height && Math.random() > 0.96) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    }, 50);

    return () => clearInterval(interval);
  }, [matrixMode]);

  const appendLines = (...newLines: string[]) => {
    setLines((prev) => [...prev, ...newLines]);
  };

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    soundEngine.playClick();
    appendLines(`C:\\HAUNTED> ${raw}`);

    switch (cmd) {
      case 'help':
        appendLines(
          'Available Haunted Commands:',
          '  neofetch  - Display cursed 1999 hardware specs',
          '  hack      - Initiate dramatic Hollywood mainframe breach',
          '  matrix    - Toggle live digital phosphor rain backdrop',
          '  fortune   - Consult the Y2K silicon oracle',
          '  secrets   - Check Easter Egg discovery status',
          '  konami    - Activate secret Overdrive dimension',
          '  meltdown  - Launch DO_NOT_PRESS.EXE hazard module',
          '  clear     - Wipe terminal buffer',
          ''
        );
        break;

      case 'neofetch':
        appendLines(...NEOFETCH_ART.split('\n'), '');
        break;

      case 'matrix':
        setMatrixMode((prev) => {
          const next = !prev;
          appendLines(
            next
              ? '[MATRIX.SYS] Phosphor rain ENABLED. Follow the white rabbit...'
              : '[MATRIX.SYS] Phosphor rain DISABLED.',
            ''
          );
          return next;
        });
        onUnlockEgg('master_hacker');
        break;

      case 'hack':
        soundEngine.playGlitch();
        appendLines('[*] Dialing 56k modem into Area 51 subnet...');
        setTimeout(() => appendLines('[*] Bypassing Norton Ghost Firewall 1999... [OK]'), 280);
        setTimeout(() => appendLines('[*] Downloading extra RAM (128MB)... [SUCCESS]'), 580);
        setTimeout(() => {
          appendLines('[+] ACCESS GRANTED! Mainframe Phantom status unlocked!', '');
          onUnlockEgg('master_hacker');
        }, 900);
        break;

      case 'fortune':
        appendLines(FORTUNES[Math.floor(Math.random() * FORTUNES.length)], '');
        break;

      case 'secrets':
        appendLines(
          `🏆 Secrets Discovered: ${unlockedCount}/7`,
          'Opening Secrets & Trophies tracker...',
          ''
        );
        onLaunchApp('trophies');
        break;

      case 'konami':
        appendLines('⚡ KONAMI SEQUENCE ACCEPTED: Entering OVERDRIVE theme!', '');
        onUnlockEgg('konami_overdrive');
        break;

      case 'meltdown':
        appendLines('☢️ WARNING: Launching DO_NOT_PRESS.EXE...', '');
        onLaunchApp('meltdown');
        break;

      case 'clear':
        setLines(['Buffer cleared. Type "help" for commands.', '']);
        break;

      default:
        appendLines(
          `Bad command or haunted file name: "${cmd}". Type "help" for valid spells.`,
          ''
        );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput('');
  };

  return (
    <div className="term-app">
      {matrixMode && (
        <canvas ref={canvasRef} width={580} height={360} className="term-matrix-canvas" />
      )}

      <div className="term-quick-bar">
        {QUICK_CMDS.map((c) => (
          <button key={c} type="button" className="term-chip" onClick={() => runCommand(c)}>
            ${c}
          </button>
        ))}
      </div>

      <div className="term-output">
        {lines.map((line, i) => (
          <pre key={i} className="term-line">
            {line}
          </pre>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="term-input-row" onSubmit={handleSubmit}>
        <span className="term-prompt">C:\HAUNTED&gt;</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a command (e.g. hack, matrix, neofetch)..."
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="retro-btn-sm">
          RUN
        </button>
      </form>
    </div>
  );
};
