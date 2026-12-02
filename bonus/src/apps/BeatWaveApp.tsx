import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface BeatWaveAppProps {
  onPlayStateChange: (playing: boolean) => void;
  onUnlockDjEgg: () => void;
}

type Grid = boolean[][]; // 5 tracks x 16 steps

const TRACKS = [
  { name: '🥁 KICK', color: '#ff2a85' },
  { name: '⚡ SNARE', color: '#ffbe0b' },
  { name: '✨ HIHAT', color: '#00f5d4' },
  { name: '🎸 BASS', color: '#9b5de5' },
  { name: '🎹 LEAD', color: '#00bbf9' },
];

const SCALES: Record<string, { bass: number[]; lead: number[] }> = {
  'C Minor Vapor': {
    bass: [65.41, 65.41, 77.78, 87.31, 98.0, 77.78, 65.41, 58.27],
    lead: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25, 392.0, 311.13],
  },
  'A Haunted Phrygian': {
    bass: [55.0, 58.27, 65.41, 55.0, 82.41, 73.42, 58.27, 55.0],
    lead: [220.0, 233.08, 293.66, 329.63, 349.23, 440.0, 349.23, 233.08],
  },
  'F# Cyber Rave': {
    bass: [92.5, 92.5, 110.0, 123.47, 138.59, 110.0, 82.41, 92.5],
    lead: [369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 554.37, 440.0],
  },
};

const PRESETS: Record<string, Grid> = {
  'Haunted Floppy': [
    [true, false, false, false, true, false, false, false, true, false, false, false, true, false, true, false],
    [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, true],
    [true, false, true, false, true, false, true, true, true, false, true, false, true, false, true, true],
    [true, false, false, true, false, false, true, false, true, false, true, false, false, true, false, false],
    [true, false, true, false, false, true, false, true, true, false, false, true, true, false, true, false],
  ],
  'Y2K Rave': [
    [true, false, false, true, true, false, false, false, true, false, false, true, true, false, true, false],
    [false, false, false, false, true, false, false, true, false, false, false, false, true, false, false, false],
    [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, true],
    [true, true, false, true, false, true, true, false, true, true, false, true, false, true, false, true],
    [false, true, false, true, true, false, true, false, false, true, false, true, true, false, true, true],
  ],
  'Dial-Up Funk': [
    [true, false, false, false, false, false, true, false, false, true, false, false, true, false, false, false],
    [false, false, false, false, true, false, false, false, false, false, false, false, true, false, true, false],
    [true, true, true, false, true, true, true, false, true, true, true, false, true, true, false, true],
    [true, false, true, false, false, true, false, false, true, false, false, true, false, false, true, false],
    [false, false, true, true, false, false, true, false, false, true, false, false, true, true, false, true],
  ],
};

export const BeatWaveApp: React.FC<BeatWaveAppProps> = ({ onPlayStateChange, onUnlockDjEgg }) => {
  const [grid, setGrid] = useState<Grid>(() => PRESETS['Haunted Floppy'].map((r) => [...r]));
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(124);
  const [scaleName, setScaleName] = useState<string>('C Minor Vapor');
  const [currentStep, setCurrentStep] = useState<number>(-1);

  const gridRef = useRef(grid);
  const scaleRef = useRef(scaleName);

  useEffect(() => {
    gridRef.current = grid;
  }, [grid]);

  useEffect(() => {
    scaleRef.current = scaleName;
  }, [scaleName]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onPlayStateChange(isPlaying);
    return () => onPlayStateChange(false);
  }, [isPlaying, onPlayStateChange]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let step = 0;
    const stepMs = (60 / bpm / 4) * 1000;

    const tick = () => {
      setCurrentStep(step);
      const activeGrid = gridRef.current;
      const scale = SCALES[scaleRef.current] || SCALES['C Minor Vapor'];

      if (activeGrid[0][step]) soundEngine.triggerKick();
      if (activeGrid[1][step]) soundEngine.triggerSnare();
      if (activeGrid[2][step]) soundEngine.triggerHiHat();
      if (activeGrid[3][step]) {
        soundEngine.triggerBass(scale.bass[step % scale.bass.length]);
      }
      if (activeGrid[4][step]) {
        soundEngine.triggerLead(scale.lead[(step * 3 + (step > 7 ? 1 : 0)) % scale.lead.length]);
      }
      step = (step + 1) % 16;
    };

    tick();
    const id = setInterval(tick, stepMs);
    return () => clearInterval(id);
  }, [isPlaying, bpm]);

  // Live Web Audio Oscilloscope
  useEffect(() => {
    let raf = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = 'rgba(10, 4, 26, 0.38)';
      ctx.fillRect(0, 0, w, h);

      const analyser = isPlaying ? soundEngine.getAnalyser() : null;
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isPlaying ? '#00f5d4' : '#5e4b8b';
      ctx.beginPath();

      if (analyser) {
        const bufferLen = analyser.frequencyBinCount;
        const data = new Uint8Array(bufferLen);
        analyser.getByteTimeDomainData(data);
        const slice = w / bufferLen;
        let x = 0;
        for (let i = 0; i < bufferLen; i++) {
          const v = data[i] / 128.0;
          const y = (v * h) / 2;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          x += slice;
        }
      } else {
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
      }
      ctx.stroke();
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const toggleCell = (row: number, col: number) => {
    soundEngine.playClick();
    setGrid((prev) => {
      const next = prev.map((r) => [...r]);
      next[row][col] = !next[row][col];
      return next;
    });
  };

  const handleTogglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (!next) {
      setCurrentStep(-1);
    }
    if (next) {
      onUnlockDjEgg();
    }
  };

  const handleRandomize = () => {
    soundEngine.playGlitch();
    setGrid(
      TRACKS.map((_, rIdx) =>
        Array.from({ length: 16 }, (__, cIdx) => {
          if (rIdx === 0) return cIdx % 4 === 0 || Math.random() < 0.18;
          if (rIdx === 1) return cIdx % 8 === 4 || Math.random() < 0.12;
          if (rIdx === 2) return cIdx % 2 === 0 || Math.random() < 0.35;
          return Math.random() < 0.32;
        })
      )
    );
  };

  const handleClear = () => {
    soundEngine.playClick();
    setGrid(TRACKS.map(() => Array(16).fill(false)));
  };

  return (
    <div className="beat-app">
      <div className="beat-top-bar">
        <button
          type="button"
          className={`beat-play-btn ${isPlaying ? 'playing' : ''}`}
          onClick={handleTogglePlay}
        >
          {isPlaying ? '⏹ STOP LOOP' : '▶ PLAY SYNTH'}
        </button>

        <label className="beat-control">
          <span>BPM: {bpm}</span>
          <input
            type="range"
            min={84}
            max={164}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
          />
        </label>

        <label className="beat-control">
          <span>Scale:</span>
          <select value={scaleName} onChange={(e) => setScaleName(e.target.value)}>
            {Object.keys(SCALES).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <canvas ref={canvasRef} width={170} height={42} className="beat-scope" />
      </div>

      <div className="beat-presets-bar">
        <span className="beat-preset-label">Presets:</span>
        {Object.keys(PRESETS).map((name) => (
          <button
            key={name}
            type="button"
            className="retro-btn-sm"
            onClick={() => {
              soundEngine.playClick();
              setGrid(PRESETS[name].map((r) => [...r]));
            }}
          >
            💿 {name}
          </button>
        ))}
        <button type="button" className="retro-btn-sm" onClick={handleRandomize}>
          🎲 Randomize
        </button>
        <button type="button" className="retro-btn-sm" onClick={handleClear}>
          🧹 Clear
        </button>
      </div>

      <div className="beat-sequencer-scroll">
        <div className="beat-grid">
          {TRACKS.map((track, rIdx) => (
            <div key={track.name} className="beat-row">
              <div className="beat-track-label" style={{ borderLeftColor: track.color }}>
                {track.name}
              </div>
              <div className="beat-steps">
                {grid[rIdx].map((active, cIdx) => {
                  const isCurrent = currentStep === cIdx;
                  return (
                    <button
                      key={cIdx}
                      type="button"
                      className={`beat-cell ${active ? 'active' : ''} ${isCurrent ? 'playhead' : ''} ${
                        cIdx % 4 === 0 ? 'beat-bar-start' : ''
                      }`}
                      style={active ? { backgroundColor: track.color, boxShadow: `0 0 8px ${track.color}` } : undefined}
                      onClick={() => toggleCell(rIdx, cIdx)}
                      aria-label={`${track.name} step ${cIdx + 1}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="beat-footer-tip">
        💡 Tip: Bytey dances automatically whenever a BeatWave 99 groove is playing!
      </div>
    </div>
  );
};
