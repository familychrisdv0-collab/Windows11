import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Film, Image as ImageIcon, Monitor, Sparkles, Video } from 'lucide-react';
import type { ObsScene, ObsSceneElement, ObsTransitionType } from '../../types/obs';
import { WindowsDesktopMirror } from './WindowsDesktopMirror';

interface ObsStageCanvasProps {
  scene: ObsScene;
  transitionType: ObsTransitionType;
  transitionDurationMs: number;
  streamerName: string;
  avatarMode: 'photo' | 'emoji';
  avatarUrl: string;
  avatarEmoji: string;
  isLive?: boolean;
  isRecording?: boolean;
  selectedElementId?: string | null;
  onSelectElement?: (id: string) => void;
  onMoveElementPct?: (id: string, xPct: number, yPct: number) => void;
  screenCaptureActive?: boolean;
  liveWebcamStream?: MediaStream | null;
  compactHud?: boolean;
}

const LiveStreamVideo: React.FC<{
  stream: MediaStream;
  mirrored?: boolean;
}> = ({ stream, mirrored = false }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    node.srcObject = stream;
    void node.play().catch(() => {});
    return () => {
      if (node.srcObject === stream) {
        node.srcObject = null;
      }
    };
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      muted
      playsInline
      className={`w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
    />
  );
};

function getTransitionVariants(type: ObsTransitionType) {
  switch (type) {
    case 'cut':
      return {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 1 },
      };
    case 'slide':
      return {
        initial: { opacity: 0, x: 96 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -96 },
      };
    case 'zoom':
      return {
        initial: { opacity: 0, scale: 0.78 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 1.18 },
      };
    case 'wipe':
      return {
        initial: { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
        animate: { opacity: 1, clipPath: 'inset(0 0% 0 0)' },
        exit: { opacity: 0, clipPath: 'inset(0 0 0 100%)' },
      };
    case 'spin':
      return {
        initial: { opacity: 0, scale: 0.72, rotate: -10 },
        animate: { opacity: 1, scale: 1, rotate: 0 },
        exit: { opacity: 0, scale: 0.72, rotate: 10 },
      };
    case 'stinger':
      return {
        initial: { opacity: 0, y: 48, scale: 1.06 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: -48, scale: 0.94 },
      };
    case 'fade':
    default:
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
  }
}

export const ObsStageCanvas: React.FC<ObsStageCanvasProps> = ({
  scene,
  transitionType,
  transitionDurationMs,
  streamerName,
  avatarMode,
  avatarUrl,
  avatarEmoji,
  isLive = false,
  isRecording = false,
  selectedElementId,
  onSelectElement,
  onMoveElementPct,
  screenCaptureActive = false,
  liveWebcamStream = null,
  compactHud = false,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
    widthPct: number;
    heightPct: number;
  } | null>(null);

  const variants = getTransitionVariants(transitionType);
  const durationSec =
    transitionType === 'cut' ? 0 : Math.max(0.15, Math.min(1.4, transitionDurationMs / 1000));

  useEffect(() => {
    if (!onMoveElementPct) return;

    const handleMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      const box = stageRef.current?.getBoundingClientRect();
      if (!ds || !box || box.width === 0 || box.height === 0) return;

      const dxPct = ((e.clientX - ds.startX) / box.width) * 100;
      const dyPct = ((e.clientY - ds.startY) / box.height) * 100;
      const nextX = Math.max(0, Math.min(100 - Math.min(ds.widthPct, 95), Math.round(ds.origXPct + dxPct)));
      const nextY = Math.max(0, Math.min(100 - Math.min(ds.heightPct, 95), Math.round(ds.origYPct + dyPct)));
      onMoveElementPct(ds.id, nextX, nextY);
    };

    const handleUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [onMoveElementPct]);

  const startDrag = (e: React.PointerEvent, el: ObsSceneElement) => {
    e.stopPropagation();
    onSelectElement?.(el.id);
    if (!onMoveElementPct) return;
    dragStateRef.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origXPct: el.xPct,
      origYPct: el.yPct,
      widthPct: el.widthPct,
      heightPct: el.heightPct,
    };
  };

  const renderRedHandles = (selected: boolean) =>
    selected && onSelectElement ? (
      <>
        <span className="pointer-events-none absolute -top-1 -left-1 w-2 h-2 bg-[#EF4444] border border-white/80 z-30" />
        <span className="pointer-events-none absolute -top-1 -right-1 w-2 h-2 bg-[#EF4444] border border-white/80 z-30" />
        <span className="pointer-events-none absolute -bottom-1 -left-1 w-2 h-2 bg-[#EF4444] border border-white/80 z-30" />
        <span className="pointer-events-none absolute -bottom-1 -right-1 w-2 h-2 bg-[#EF4444] border border-white/80 z-30" />
      </>
    ) : null;

  const renderElement = (el: ObsSceneElement) => {
    if (!el.visible) return null;
    const isSelected = selectedElementId === el.id;
    const commonClass = `absolute overflow-visible ${
      onSelectElement ? 'cursor-move' : 'pointer-events-none'
    } ${isSelected ? 'ring-2 ring-[#EF4444]' : ''}`;

    const style: React.CSSProperties = {
      left: `${el.xPct}%`,
      top: `${el.yPct}%`,
      width: `${el.widthPct}%`,
      height: `${el.heightPct}%`,
      opacity: (el.opacity ?? 100) / 100,
    };

    if (el.kind === 'backdrop') {
      return (
        <div
          key={el.id}
          onPointerDown={(e) => startDrag(e, el)}
          style={{
            ...style,
            background: `radial-gradient(circle at 25% 25%, ${el.accentHex}88 0%, #090D16 78%)`,
          }}
          className={commonClass}
        >
          <div className="w-full h-full overflow-hidden">
            <div
              className="w-full h-full opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
          </div>
          {renderRedHandles(isSelected)}
        </div>
      );
    }

    if (el.kind === 'image') {
      return (
        <div
          key={el.id}
          onPointerDown={(e) => startDrag(e, el)}
          style={style}
          className={`${commonClass} rounded-[4px] bg-slate-900 shadow-lg`}
        >
          <div className="w-full h-full overflow-hidden rounded-[4px] relative">
            {el.mediaUrl ? (
              <img
                src={el.mediaUrl}
                alt={el.label}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-slate-300 gap-1 text-xs">
                <ImageIcon className="w-5 h-5 text-sky-400" />
                <span>Picture Source</span>
              </div>
            )}
          </div>
          {renderRedHandles(isSelected)}
        </div>
      );
    }

    if (el.kind === 'video') {
      const isPreset = el.mediaUrl?.startsWith('preset-video://');
      return (
        <div
          key={el.id}
          onPointerDown={(e) => startDrag(e, el)}
          style={style}
          className={`${commonClass} rounded-[4px] bg-[#0B0D14] shadow-xl`}
        >
          <div className="w-full h-full overflow-hidden rounded-[4px] relative flex items-center justify-center">
            {el.mediaUrl && !isPreset ? (
              <video
                src={el.mediaUrl}
                autoPlay
                loop={el.videoLoop ?? true}
                muted={el.videoMuted ?? true}
                playsInline
                className="w-full h-full object-cover"
              />
            ) : el.mediaUrl === 'preset-video://retro-grid' ? (
              <div className="w-full h-full relative bg-[#090616] overflow-hidden flex flex-col items-center justify-center">
                <motion.div
                  animate={{ backgroundPositionY: ['0px', '32px'] }}
                  transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                  className="absolute inset-0 opacity-60"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(244,63,94,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.35) 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                  }}
                />
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-20 h-20 rounded-full bg-gradient-to-b from-amber-400 to-rose-600 blur-[1px] opacity-85"
                />
                <span className="relative z-10 mt-2 text-[10px] font-mono text-white/80 bg-black/50 px-2 py-0.5 rounded">
                  Media Loop · Retro Grid
                </span>
              </div>
            ) : el.mediaUrl === 'preset-video://neon-wave' ? (
              <div className="w-full h-full relative bg-[#07111F] overflow-hidden flex flex-col justify-end p-4">
                <div className="flex items-end gap-1.5 h-3/4 w-full">
                  {[0.5, 0.9, 0.65, 0.98, 0.72, 0.85, 0.45, 0.92, 0.68, 0.8].map((h, i) => (
                    <motion.div
                      key={i}
                      animate={{ scaleY: [0.25, h, 0.35] }}
                      transition={{ duration: 0.7 + i * 0.08, repeat: Infinity, ease: 'easeInOut' }}
                      style={{ backgroundColor: el.accentHex }}
                      className="flex-1 h-full rounded-t-[3px] origin-bottom opacity-85"
                    />
                  ))}
                </div>
                <span className="relative z-10 mt-1 text-[10px] font-mono text-white/75">
                  Media Video · Neon Synth Wave
                </span>
              </div>
            ) : (
              <div className="w-full h-full relative bg-gradient-to-br from-[#0F2046] via-[#1B3B73] to-[#0B1220] overflow-hidden flex items-center justify-center">
                <motion.div
                  animate={{ rotate: [0, 360], scale: [1, 1.15, 1] }}
                  transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                  className="w-44 h-44 rounded-[38%] bg-gradient-to-tr from-sky-400/50 via-blue-500/40 to-indigo-400/50 blur-xl"
                />
                <div className="relative z-10 flex items-center gap-1.5 text-[11px] font-medium text-white/85 bg-black/40 px-2.5 py-1 rounded">
                  <Film className="w-3.5 h-3.5 text-sky-400" />
                  <span>Bloom Motion Video</span>
                </div>
              </div>
            )}
          </div>
          {renderRedHandles(isSelected)}
        </div>
      );
    }

    if (el.kind === 'screen') {
      return (
        <div
          key={el.id}
          onPointerDown={(e) => startDrag(e, el)}
          style={{
            ...style,
            borderColor: `${el.accentHex}85`,
          }}
          className={`${commonClass} rounded-[6px] border bg-[#0E1729] shadow-xl`}
        >
          <div className="w-full h-full overflow-hidden rounded-[6px] relative flex flex-col">
            {screenCaptureActive ? (
              <WindowsDesktopMirror fallbackLabel={el.text || 'Windows 11 Screen Capture'} />
            ) : (
              <div className="w-full h-full bg-[#090D16] flex flex-col items-center justify-center p-4 text-center gap-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Monitor className="w-5 h-5" />
                </div>
                <div className="text-xs font-semibold text-white">
                  {el.text || 'Windows 11 Desktop Capture'}
                </div>
                <div className="text-[11px] text-slate-400 max-w-[260px]">
                  Click <strong className="text-emerald-400">Share Screen</strong> in OBS Studio to show everything you do on your Windows 11 screen.
                </div>
              </div>
            )}
          </div>
          {renderRedHandles(isSelected)}
        </div>
      );
    }

    if (el.kind === 'webcam') {
      return (
        <div
          key={el.id}
          onPointerDown={(e) => startDrag(e, el)}
          style={{
            ...style,
            borderColor: el.accentHex,
          }}
          className={`${commonClass} rounded-[8px] border-2 bg-slate-900/95 shadow-2xl`}
        >
          <div className="w-full h-full overflow-hidden rounded-[6px] relative flex flex-col items-center justify-center">
            {liveWebcamStream ? (
              <LiveStreamVideo stream={liveWebcamStream} mirrored />
            ) : (
              <div className="flex flex-col items-center justify-center p-2">
                <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center overflow-hidden bg-slate-800 border border-white/20 shadow-md">
                  {avatarMode === 'emoji' ? (
                    <span className="text-2xl sm:text-3xl leading-none">{avatarEmoji}</span>
                  ) : (
                    <img
                      src={avatarUrl}
                      alt={streamerName}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="mt-1 px-2 py-0.5 rounded bg-black/60 text-[10px] font-semibold text-white truncate max-w-full flex items-center gap-1">
                  <Video className="w-2.5 h-2.5 text-sky-400 shrink-0" />
                  <span className="truncate">{streamerName || 'Webcam'}</span>
                </div>
              </div>
            )}
          </div>
          {renderRedHandles(isSelected)}
        </div>
      );
    }

    if (el.kind === 'alert') {
      return (
        <div
          key={el.id}
          onPointerDown={(e) => startDrag(e, el)}
          style={{
            ...style,
            borderColor: `${el.accentHex}99`,
          }}
          className={`${commonClass} rounded-[8px] border bg-slate-950/90 backdrop-blur-md shadow-lg`}
        >
          <div className="w-full h-full px-3 flex items-center gap-2.5 overflow-hidden">
            <div
              style={{ backgroundColor: `${el.accentHex}26`, color: el.accentHex }}
              className="w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0"
            >
              <Bell className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1 text-xs font-medium text-white truncate">
              {el.text || el.label}
            </div>
          </div>
          {renderRedHandles(isSelected)}
        </div>
      );
    }

    // Text (GDI+) overlay with custom Font Family, Size, Bold, Italic & Color
    return (
      <div
        key={el.id}
        onPointerDown={(e) => startDrag(e, el)}
        style={{
          ...style,
          backgroundColor: `${el.accentHex}22`,
          borderColor: `${el.accentHex}85`,
        }}
        className={`${commonClass} rounded-[6px] border backdrop-blur-sm shadow-lg`}
      >
        <div
          className="w-full h-full px-3 flex items-center justify-center text-center overflow-hidden"
          style={{
            fontFamily: el.fontFamily || 'Impact, "Arial Black", sans-serif',
            fontSize: `${el.fontSizePx || 22}px`,
            fontWeight: el.fontWeight || 'bold',
            fontStyle: el.fontStyle || 'normal',
            color: '#FFFFFF',
            textShadow: '0 2px 6px rgba(0,0,0,0.85)',
          }}
        >
          <span className="truncate">{el.text || el.label}</span>
        </div>
        {renderRedHandles(isSelected)}
      </div>
    );
  };

  return (
    <div
      ref={stageRef}
      onPointerDown={() => onSelectElement?.('')}
      className="relative w-full aspect-video rounded-[4px] overflow-hidden bg-black border border-[#363945] shadow-2xl select-none"
    >
      <AnimatePresence mode={transitionType === 'cut' ? 'sync' : 'wait'}>
        <motion.div
          key={scene.id}
          initial={variants.initial}
          animate={variants.animate}
          exit={variants.exit}
          transition={{ duration: durationSec, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0"
        >
          {scene.elements.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <Sparkles className="w-5 h-5 text-slate-500" />
              <span>No active sources — click + in Sources dock</span>
            </div>
          ) : (
            scene.elements.map((el) => renderElement(el))
          )}
        </motion.div>
      </AnimatePresence>

      {/* Top HUD Overlays */}
      {!compactHud && (
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none z-20">
          <div className="px-2 py-0.5 rounded-[3px] bg-black/65 text-[10px] font-medium text-slate-200 border border-white/10">
            {scene.name}
            {scene.hotkey ? ` · [${scene.hotkey}]` : ''}
          </div>
          <div className="flex items-center gap-1.5">
            {isRecording && (
              <span className="px-2 py-0.5 rounded-[3px] bg-amber-600 text-white text-[10px] font-semibold">
                REC
              </span>
            )}
            {isLive && (
              <span className="px-2 py-0.5 rounded-[3px] bg-red-600 text-white text-[10px] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                LIVE
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
