import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface PixelgeistAppProps {
  onSetWallpaper: (dataUrl: string) => void;
}

type BrushMode = 'neon' | 'rainbow' | 'kaleidoscope' | 'glitch';

const PALETTE = [
  '#00f5d4',
  '#ff2a85',
  '#fee440',
  '#9b5de5',
  '#00bbf9',
  '#39ff14',
  '#ff6b00',
  '#ffffff',
  '#1b0636',
];

export const PixelgeistApp: React.FC<PixelgeistAppProps> = ({ onSetWallpaper }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [brushMode, setBrushMode] = useState<BrushMode>('kaleidoscope');
  const [color, setColor] = useState<string>('#00f5d4');
  const [brushSize, setBrushSize] = useState<number>(5);
  const [history, setHistory] = useState<ImageData[]>([]);
  const [wallpaperSavedToast, setWallpaperSavedToast] = useState(false);

  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const hueRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Seed with dark cosmic grid + starter mandala spark
    ctx.fillStyle = '#0f0524';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(0, 245, 212, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }, []);

  const saveSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => [...prev.slice(-14), snap]);
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const drawSegment = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    hueRef.current = (hueRef.current + 5) % 360;
    const strokeColor = brushMode === 'rainbow' ? `hsl(${hueRef.current}, 100%, 60%)` : color;

    if (brushMode === 'glitch') {
      // Chromatic RGB split blocks
      const offsets = [
        { dx: -6, dy: -2, c: '#ff2a85' },
        { dx: 6, dy: 2, c: '#00f5d4' },
        { dx: 0, dy: 0, c: strokeColor },
      ];
      offsets.forEach((o) => {
        ctx.fillStyle = o.c;
        ctx.fillRect(to.x + o.dx - brushSize * 1.5, to.y + o.dy - brushSize * 0.8, brushSize * 3, brushSize * 1.6);
      });
      return;
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;
    ctx.strokeStyle = strokeColor;
    ctx.shadowBlur = 10;
    ctx.shadowColor = strokeColor;

    const strokeLine = (ax: number, ay: number, bx: number, by: number) => {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    };

    strokeLine(from.x, from.y, to.x, to.y);

    if (brushMode === 'kaleidoscope') {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      // 4-way mirror symmetry
      strokeLine(cx * 2 - from.x, from.y, cx * 2 - to.x, to.y);
      strokeLine(from.x, cy * 2 - from.y, to.x, cy * 2 - to.y);
      strokeLine(cx * 2 - from.x, cy * 2 - from.y, cx * 2 - to.x, cy * 2 - to.y);
    }

    ctx.shadowBlur = 0;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    saveSnapshot();
    drawingRef.current = true;
    const pos = getCoords(e);
    lastPosRef.current = pos;
    drawSegment(pos, { x: pos.x + 0.5, y: pos.y + 0.5 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current) return;
    const pos = getCoords(e);
    drawSegment(lastPosRef.current, pos);
    lastPosRef.current = pos;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || history.length === 0) return;
    soundEngine.playClick();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const prev = history[history.length - 1];
    ctx.putImageData(prev, 0, 0);
    setHistory((h) => h.slice(0, -1));
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    saveSnapshot();
    soundEngine.playClick();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0f0524';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleGenerateSynthArt = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    saveSnapshot();
    soundEngine.playGlitch();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Procedural vaporwave horizon + glitch stars
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#090119');
    grad.addColorStop(0.55, '#3c096c');
    grad.addColorStop(1, '#ff007f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Neon sun
    ctx.fillStyle = '#fee440';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height * 0.45, 58, 0, Math.PI * 2);
    ctx.fill();

    // Horizon grid
    ctx.strokeStyle = '#00f5d4';
    ctx.lineWidth = 1.5;
    const horizon = canvas.height * 0.58;
    for (let i = 0; i < 9; i++) {
      const y = horizon + i * i * 2.4;
      if (y <= canvas.height) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    }
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2 + i * 14, horizon);
      ctx.lineTo(canvas.width / 2 + i * 75, canvas.height);
      ctx.stroke();
    }
  };

  const handleApplyWallpaper = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    onSetWallpaper(url);
    setWallpaperSavedToast(true);
    setTimeout(() => setWallpaperSavedToast(false), 2400);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.playClick();
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'glitchos-99-art.png';
    a.click();
  };

  return (
    <div className="paint-app">
      <div className="paint-toolbar">
        <div className="paint-modes">
          {(
            [
              { id: 'kaleidoscope', label: '❄️ Kaleidoscope' },
              { id: 'neon', label: '🖌️ Neon' },
              { id: 'rainbow', label: '🌈 Rainbow' },
              { id: 'glitch', label: '👾 Glitch Stamp' },
            ] as { id: BrushMode; label: string }[]
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              className={`retro-btn-sm ${brushMode === b.id ? 'active-tool' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setBrushMode(b.id);
              }}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="paint-palette-row">
          <div className="paint-swatches">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                className={`paint-swatch ${color === c ? 'selected' : ''}`}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>

          <label className="paint-size-label">
            Size:
            <input
              type="range"
              min={2}
              max={18}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      <div className="paint-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={560}
          height={310}
          className="paint-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>

      <div className="paint-actions-bar">
        <button type="button" className="retro-btn-sm" onClick={handleUndo} disabled={history.length === 0}>
          ↩ Undo
        </button>
        <button type="button" className="retro-btn-sm" onClick={handleGenerateSynthArt}>
          🌅 Synth Horizon
        </button>
        <button type="button" className="retro-btn-sm" onClick={handleClear}>
          🗑️ Clear
        </button>
        <button type="button" className="retro-btn-sm" onClick={handleDownload}>
          💾 Save PNG
        </button>
        <button type="button" className="retro-btn-accent" onClick={handleApplyWallpaper}>
          {wallpaperSavedToast ? '✅ Wallpaper Applied!' : '✨ Set as OS Wallpaper'}
        </button>
      </div>
    </div>
  );
};
