import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface Cell {
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

const ROWS = 9;
const COLS = 9;
const MINES = 10;

const HAUNTED_WHISPERS = [
  '👁️ Spirit Radar: "I sense zero mines in the corners... probably."',
  '👻 Ghostly Tip: Right-click or toggle 🚩 Flag Mode on touchscreens!',
  '🔮 A phantom whispers: "Every safe combo charges your Psychic Peek!"',
  '💀 Plot Twist: That last tile was 1 millimeter away from ectoplasm.',
];

function createEmptyBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({
      isMine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );
}

function populateMines(board: Cell[][], safeR: number, safeC: number): Cell[][] {
  const next = board.map((row) => row.map((c) => ({ ...c })));
  let placed = 0;
  while (placed < MINES) {
    const r = Math.floor(Math.random() * ROWS);
    const c = Math.floor(Math.random() * COLS);
    if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
    if (!next[r][c].isMine) {
      next[r][c].isMine = true;
      placed++;
    }
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (next[r][c].isMine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && next[nr][nc].isMine) {
            count++;
          }
        }
      }
      next[r][c].adjacent = count;
    }
  }
  return next;
}

export const MinesweeperApp: React.FC = () => {
  const [board, setBoard] = useState<Cell[][]>(() => createEmptyBoard());
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [flagMode, setFlagMode] = useState(false);
  const [psychicCharges, setPsychicCharges] = useState(2);
  const [whisper, setWhisper] = useState('👻 First click is ALWAYS 100% safe. Use Psychic Peek if stuck!');

  const flagsPlaced = board.flat().filter((c) => c.flagged).length;

  const revealFlood = (grid: Cell[][], startR: number, startC: number) => {
    const stack: [number, number][] = [[startR, startC]];
    while (stack.length > 0) {
      const [r, c] = stack.pop()!;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) continue;
      const cell = grid[r][c];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      if (cell.adjacent === 0 && !cell.isMine) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) stack.push([r + dr, c + dc]);
          }
        }
      }
    }
  };

  const checkVictory = (grid: Cell[][]) => {
    const unrevealedSafe = grid.flat().filter((c) => !c.isMine && !c.revealed).length;
    if (unrevealedSafe === 0) {
      setStatus('won');
      soundEngine.playAchievement();
      setWhisper('🏆 CURSE BROKEN! Every haunted mine has been neutralized!');
    }
  };

  const handleCellClick = (r: number, c: number) => {
    if (status !== 'playing') return;
    if (flagMode) {
      handleToggleFlag(r, c);
      return;
    }

    let working = board.map((row) => row.map((cell) => ({ ...cell })));
    if (!started) {
      working = populateMines(working, r, c);
      setStarted(true);
    }

    const target = working[r][c];
    if (target.flagged || target.revealed) return;

    if (target.isMine) {
      soundEngine.playExplosion();
      working.forEach((row) =>
        row.forEach((cell) => {
          if (cell.isMine) cell.revealed = true;
        })
      );
      setBoard(working);
      setStatus('lost');
      setWhisper('💥 PLOT TWIST! That tile contained 1999 cursed ectoplasm. Hit Reset!');
      return;
    }

    soundEngine.playClick();
    revealFlood(working, r, c);
    setBoard(working);
    if (Math.random() < 0.35) {
      setWhisper(HAUNTED_WHISPERS[Math.floor(Math.random() * HAUNTED_WHISPERS.length)]);
    }
    checkVictory(working);
  };

  const handleToggleFlag = (r: number, c: number) => {
    if (status !== 'playing') return;
    const cell = board[r][c];
    if (cell.revealed) return;
    soundEngine.playClick();
    const next = board.map((row) => row.map((item) => ({ ...item })));
    next[r][c].flagged = !next[r][c].flagged;
    setBoard(next);
  };

  const handlePsychicPeek = () => {
    if (status !== 'playing' || psychicCharges <= 0) return;
    let working = board.map((row) => row.map((cell) => ({ ...cell })));
    if (!started) {
      working = populateMines(working, 4, 4);
      setStarted(true);
    }

    const candidates: [number, number][] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!working[r][c].isMine && !working[r][c].revealed) {
          candidates.push([r, c]);
        }
      }
    }
    if (candidates.length === 0) return;

    const [pr, pc] = candidates[Math.floor(Math.random() * candidates.length)];
    soundEngine.playPetChirp();
    revealFlood(working, pr, pc);
    setBoard(working);
    setPsychicCharges((p) => p - 1);
    setWhisper(`🔮 Psychic Radar revealed a safe zone at Row ${pr + 1}, Col ${pc + 1}!`);
    checkVictory(working);
  };

  const handleReset = () => {
    soundEngine.playClick();
    setBoard(createEmptyBoard());
    setStarted(false);
    setStatus('playing');
    setPsychicCharges(2);
    setWhisper('👻 Fresh timeline loaded! First click is guaranteed safe.');
  };

  return (
    <div className="mine-app">
      <div className="mine-hud">
        <div className="mine-counter">💣 {Math.max(0, MINES - flagsPlaced)}</div>

        <button type="button" className="mine-face-btn" onClick={handleReset} title="New Game">
          {status === 'playing' ? '😎' : status === 'won' ? '🤩' : '💀'}
        </button>

        <div className="mine-actions">
          <button
            type="button"
            className={`retro-btn-sm ${flagMode ? 'active-tool' : ''}`}
            onClick={() => {
              soundEngine.playClick();
              setFlagMode((f) => !f);
            }}
          >
            🚩 {flagMode ? 'Flag ON' : 'Flag OFF'}
          </button>
          <button
            type="button"
            className="retro-btn-sm"
            disabled={psychicCharges <= 0 || status !== 'playing'}
            onClick={handlePsychicPeek}
          >
            🔮 Peek ({psychicCharges})
          </button>
        </div>
      </div>

      <div className="mine-board">
        {board.map((row, rIdx) =>
          row.map((cell, cIdx) => (
            <button
              key={`${rIdx}-${cIdx}`}
              type="button"
              className={`mine-cell ${cell.revealed ? 'revealed' : ''} ${
                cell.revealed && cell.isMine ? 'mine-hit' : ''
              } adj-${cell.adjacent}`}
              onClick={() => handleCellClick(rIdx, cIdx)}
              onContextMenu={(e) => {
                e.preventDefault();
                handleToggleFlag(rIdx, cIdx);
              }}
            >
              {cell.revealed
                ? cell.isMine
                  ? '💣'
                  : cell.adjacent > 0
                  ? cell.adjacent
                  : ''
                : cell.flagged
                ? '🚩'
                : ''}
            </button>
          ))
        )}
      </div>

      <div className="mine-whisper">{whisper}</div>
    </div>
  );
};
