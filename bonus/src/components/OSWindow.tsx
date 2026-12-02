import React, { useRef } from 'react';
import type { AppId, WindowState } from '../types/os';
import { soundEngine } from '../audio/soundEngine';

export interface PhysicsBodySnapshot {
  x: number;
  y: number;
  angle: number;
}

interface OSWindowProps {
  win: WindowState;
  isActive: boolean;
  physicsSnap?: PhysicsBodySnapshot;
  onFocus: (id: AppId) => void;
  onClose: (id: AppId) => void;
  onMinimize: (id: AppId) => void;
  onToggleMaximize: (id: AppId) => void;
  onMove: (id: AppId, x: number, y: number) => void;
  onResize: (id: AppId, width: number, height: number) => void;
  onPhysicsGrab?: (id: AppId, clientX: number, clientY: number) => void;
  children: React.ReactNode;
}

export const OSWindow: React.FC<OSWindowProps> = ({
  win,
  isActive,
  physicsSnap,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  onResize,
  onPhysicsGrab,
  children,
}) => {
  const dragState = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeState = useRef<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  if (!win.isOpen || win.isMinimized) return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 700;

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus(win.id);

    if (physicsSnap && onPhysicsGrab) {
      e.preventDefault();
      onPhysicsGrab(win.id, e.clientX, e.clientY);
      return;
    }

    if (win.isMaximized) return;

    e.preventDefault();
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!dragState.current) return;
      const dx = ev.clientX - dragState.current.startX;
      const dy = ev.clientY - dragState.current.startY;
      const maxX = Math.max(0, window.innerWidth - 90);
      const maxY = Math.max(0, window.innerHeight - 85);
      const nextX = Math.min(maxX, Math.max(-win.width + 120, dragState.current.origX + dx));
      const nextY = Math.min(maxY, Math.max(0, dragState.current.origY + dy));
      onMove(win.id, nextX, nextY);
    };

    const handleUp = () => {
      dragState.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleResizePointerDown = (e: React.PointerEvent) => {
    if (win.isMaximized || physicsSnap) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus(win.id);

    resizeState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: win.width,
      origH: win.height,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!resizeState.current) return;
      const dw = ev.clientX - resizeState.current.startX;
      const dh = ev.clientY - resizeState.current.startY;
      const maxW = window.innerWidth - 16;
      const maxH = window.innerHeight - 60;
      const nextW = Math.min(maxW, Math.max(win.minWidth, resizeState.current.origW + dw));
      const nextH = Math.min(maxH, Math.max(win.minHeight, resizeState.current.origH + dh));
      onResize(win.id, nextW, nextH);
    };

    const handleUp = () => {
      resizeState.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  let style: React.CSSProperties;
  if (physicsSnap) {
    style = {
      left: 0,
      top: 0,
      width: Math.min(win.width, window.innerWidth - 20),
      height: Math.min(win.height, window.innerHeight - 90),
      transform: `translate3d(${physicsSnap.x}px, ${physicsSnap.y}px, 0) rotate(${physicsSnap.angle}rad)`,
      zIndex: win.zIndex,
      cursor: 'grab',
    };
  } else if (win.isMaximized || isMobile) {
    style = {
      left: isMobile ? 6 : 0,
      top: isMobile ? 6 : 0,
      width: isMobile ? 'calc(100vw - 12px)' : '100vw',
      height: isMobile ? 'calc(100dvh - 58px)' : 'calc(100dvh - 46px)',
      zIndex: win.zIndex,
    };
  } else {
    style = {
      left: win.x,
      top: win.y,
      width: Math.min(win.width, window.innerWidth - 16),
      height: Math.min(win.height, window.innerHeight - 58),
      zIndex: win.zIndex,
    };
  }

  return (
    <section
      className={`os-window ${isActive ? 'os-window-active' : 'os-window-inactive'} ${
        physicsSnap ? 'os-window-physics' : ''
      }`}
      style={style}
      onPointerDown={() => onFocus(win.id)}
    >
      <header
        className={`os-titlebar ${isActive ? 'os-titlebar-active' : 'os-titlebar-inactive'}`}
        onPointerDown={handleTitlePointerDown}
        onDoubleClick={() => {
          if (!physicsSnap) {
            soundEngine.playClick();
            onToggleMaximize(win.id);
          }
        }}
      >
        <div className="os-titlebar-left">
          <span className="os-win-icon">{win.icon}</span>
          <span className="os-win-title">{win.title}</span>
          {physicsSnap && <span className="physics-grab-tag">GRAB &amp; THROW ME!</span>}
        </div>
        <div className="os-win-controls">
          <button
            type="button"
            className="os-ctrl-btn"
            title="Minimize"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playClick();
              onMinimize(win.id);
            }}
          >
            _
          </button>
          {!isMobile && (
            <button
              type="button"
              className="os-ctrl-btn"
              title={win.isMaximized ? 'Restore' : 'Maximize'}
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playClick();
                onToggleMaximize(win.id);
              }}
            >
              {win.isMaximized ? '❐' : '□'}
            </button>
          )}
          <button
            type="button"
            className="os-ctrl-btn os-ctrl-close"
            title="Close"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playWindowClose();
              onClose(win.id);
            }}
          >
            ✕
          </button>
        </div>
      </header>

      <div className="os-window-body">{children}</div>

      {!win.isMaximized && !isMobile && !physicsSnap && (
        <div
          className="os-resize-handle"
          onPointerDown={handleResizePointerDown}
          title="Drag to resize"
        />
      )}
    </section>
  );
};
