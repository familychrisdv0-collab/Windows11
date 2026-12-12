import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { WindowInstance } from '../types/os';
import { getAppIcon } from './WinIcons';

interface WindowFrameProps {
  win: WindowInstance;
  isActive: boolean;
  onFocus: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onSnap?: (zone: 'left' | 'right' | 'maximize') => void;
  onClose: () => void;
  onMove: (x: number, y: number) => void;
  children: React.ReactNode;
}

type SnapZone = 'left' | 'right' | 'maximize' | null;

export const WindowFrame: React.FC<WindowFrameProps> = ({
  win,
  isActive,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onSnap,
  onClose,
  onMove,
  children,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [snapZone, setSnapZone] = useState<SnapZone>(null);
  const [closeHover, setCloseHover] = useState(false);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const detectSnapZone = (clientX: number, clientY: number): SnapZone => {
    const vw = window.innerWidth;
    if (clientY <= 12) return 'maximize';
    if (clientX <= 16) return 'left';
    if (clientX >= vw - 16) return 'right';
    return null;
  };

  const handlePointerDownHeader = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus();
    if (win.maximized) return;
    setIsDragging(true);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };

    let latestZone: SnapZone = null;

    const handleMove = (ev: PointerEvent) => {
      if (!dragStateRef.current) return;
      const dx = ev.clientX - dragStateRef.current.startX;
      const dy = ev.clientY - dragStateRef.current.startY;
      const nextX = Math.max(-win.width + 120, Math.min(window.innerWidth - 120, dragStateRef.current.origX + dx));
      const nextY = Math.max(0, Math.min(window.innerHeight - 84, dragStateRef.current.origY + dy));
      onMove(nextX, nextY);
      latestZone = detectSnapZone(ev.clientX, ev.clientY);
      setSnapZone(latestZone);
    };

    const handleUp = () => {
      dragStateRef.current = null;
      setIsDragging(false);
      setSnapZone(null);
      if (latestZone && onSnap) {
        onSnap(latestZone);
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const targetBounds = win.maximized
    ? {
        left: 0,
        top: 0,
        width: '100%',
        height: 'calc(100vh - 48px)',
        borderRadius: 0,
      }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        borderRadius: 7,
      };

  return (
    <>
      {/* Windows 11 Snap Assist Ghost Preview */}
      <AnimatePresence>
        {isDragging && snapZone && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            style={{
              zIndex: win.zIndex - 1,
              left: snapZone === 'right' ? 'calc(50% + 6px)' : 8,
              top: 8,
              width: snapZone === 'maximize' ? 'calc(100vw - 16px)' : 'calc(50vw - 14px)',
              height: 'calc(100vh - 64px)',
            }}
            className="fixed rounded-[8px] bg-white/35 dark:bg-white/12 border-2 border-[#0067C0]/70 dark:border-[#60CDFF]/70 backdrop-blur-md shadow-2xl pointer-events-none"
          />
        )}
      </AnimatePresence>

      <motion.section
        role="dialog"
        aria-label={win.title}
        aria-hidden={win.minimized || undefined}
        data-window-id={win.id}
        data-app-id={win.appId}
        onMouseDown={onFocus}
        initial={{
          opacity: 0,
          scale: 0.88,
          y: 22,
          left: targetBounds.left,
          top: targetBounds.top,
          width: targetBounds.width,
          height: targetBounds.height,
          borderRadius: targetBounds.borderRadius,
        }}
        animate={
          win.minimized
            ? {
                opacity: 0,
                scale: 0.62,
                y: 240,
                left: targetBounds.left,
                top: targetBounds.top,
                width: targetBounds.width,
                height: targetBounds.height,
                borderRadius: targetBounds.borderRadius,
              }
            : {
                opacity: 1,
                scale: 1,
                y: 0,
                left: targetBounds.left,
                top: targetBounds.top,
                width: targetBounds.width,
                height: targetBounds.height,
                borderRadius: targetBounds.borderRadius,
              }
        }
        exit={{ opacity: 0, scale: 0.88, y: 14, transition: { duration: 0.16, ease: 'easeIn' } }}
        transition={
          isDragging
            ? { duration: 0 }
            : { type: 'spring', stiffness: 420, damping: 32, mass: 0.82 }
        }
        style={{
          maxWidth: '100vw',
          maxHeight: 'calc(100vh - 48px)',
          zIndex: win.zIndex,
          transformOrigin: 'center bottom',
        }}
        className={`fixed flex flex-col overflow-hidden transition-shadow duration-150 win11-mica-window ${
          win.minimized ? 'pointer-events-none' : 'pointer-events-auto'
        } ${
          isActive
            ? 'shadow-[0_18px_48px_-8px_rgba(0,0,0,0.34),0_0_0_1px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_54px_-8px_rgba(0,0,0,0.65)]'
            : 'shadow-[0_8px_24px_-6px_rgba(0,0,0,0.2)] opacity-[0.98]'
        } text-slate-900 dark:text-slate-100`}
      >
        {/* Win11React-exact compact 29px Mica Titlebar */}
        <div
          onPointerDown={handlePointerDownHeader}
          onDoubleClick={(e) => {
            if (!(e.target as HTMLElement).closest('button')) {
              onToggleMaximize();
            }
          }}
          className="h-[29px] shrink-0 flex items-center justify-between pl-2.5 pr-0 win11-mica-toolbar border-b border-black/[0.06] dark:border-white/[0.06] cursor-default select-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            {getAppIcon(win.appId, 'w-3.5 h-3.5 shrink-0')}
            <span className="text-[11.5px] font-normal tracking-[0.01em] truncate text-slate-800 dark:text-slate-200">
              {win.title}
            </span>
          </div>

          <div className="flex items-center h-full shrink-0">
            <button
              type="button"
              aria-label={`Minimize ${win.title}`}
              onClick={onMinimize}
              className="w-[44px] h-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors"
            >
              <img
                src="/src/assets/images/icons/minimize.png"
                alt=""
                aria-hidden="true"
                className="w-2.5 h-2.5 object-contain dark:invert opacity-80"
              />
            </button>
            <button
              type="button"
              aria-label={win.maximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
              onClick={onToggleMaximize}
              className="w-[44px] h-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors"
            >
              <img
                src={
                  win.maximized
                    ? '/src/assets/images/icons/maxmin.png'
                    : '/src/assets/images/icons/maximize.png'
                }
                alt=""
                aria-hidden="true"
                className="w-2.5 h-2.5 object-contain dark:invert opacity-80"
              />
            </button>
            <button
              type="button"
              aria-label={`Close ${win.title}`}
              onClick={onClose}
              onMouseEnter={() => setCloseHover(true)}
              onMouseLeave={() => setCloseHover(false)}
              className="w-[46px] h-full flex items-center justify-center hover:bg-[#C42B1C] transition-colors"
            >
              <img
                src="/src/assets/images/icons/close.png"
                alt=""
                aria-hidden="true"
                className={`w-2.5 h-2.5 object-contain transition-all ${
                  closeHover ? 'invert opacity-100' : 'dark:invert opacity-80'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Window Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white/85 dark:bg-[#1E1E1E]/92">
          {children}
        </div>
      </motion.section>
    </>
  );
};
