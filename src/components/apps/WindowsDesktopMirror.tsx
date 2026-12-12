import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Monitor } from 'lucide-react';

interface WindowsDesktopMirrorProps {
  /** Optional subtle caption shown if desktop root isn't mounted (e.g. unit test) */
  fallbackLabel?: string;
}

/**
 * Mirrors the live Windows 11 Web Desktop (#win11-desktop-root) in real time
 * without ever calling OS/browser getDisplayMedia, so it works identically on
 * iPhone, tablet, and desktop and shows ONLY what you do inside this Windows 11 app.
 */
export const WindowsDesktopMirror: React.FC<WindowsDesktopMirrorProps> = ({
  fallbackLabel = 'Windows 11 Desktop Capture',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const [scaleMetrics, setScaleMetrics] = useState<{
    srcW: number;
    srcH: number;
    scale: number;
  }>({ srcW: 1280, srcH: 720, scale: 0.25 });
  const [hasRoot, setHasRoot] = useState(true);

  const syncFrame = useCallback(() => {
    const srcRoot = document.getElementById('win11-desktop-root');
    const container = containerRef.current;
    const host = stageHostRef.current;
    if (!srcRoot || !container || !host) {
      if (!srcRoot) setHasRoot(false);
      return;
    }
    setHasRoot(true);

    const srcW = Math.max(srcRoot.clientWidth, 320);
    const srcH = Math.max(srcRoot.clientHeight, 240);
    const boxW = Math.max(container.clientWidth, 40);
    const boxH = Math.max(container.clientHeight, 30);
    const scale = Math.min(boxW / srcW, boxH / srcH);
    setScaleMetrics({ srcW, srcH, scale });

    // Clone the desktop DOM while preventing infinite mirror recursion & audio doubling
    const cloned = srcRoot.cloneNode(true) as HTMLElement;
    cloned.removeAttribute('id');
    cloned.style.width = `${srcW}px`;
    cloned.style.height = `${srcH}px`;

    // Sync live form controls (inputs, textareas, selects) before stripping mirrors
    const srcInputs = srcRoot.querySelectorAll('input, textarea, select');
    const cloneInputs = cloned.querySelectorAll('input, textarea, select');
    srcInputs.forEach((orig, idx) => {
      const target = cloneInputs[idx];
      if (!target) return;
      if (orig instanceof HTMLInputElement && target instanceof HTMLInputElement) {
        if (orig.type === 'checkbox' || orig.type === 'radio') {
          target.checked = orig.checked;
        } else {
          target.value = orig.value;
          target.setAttribute('value', orig.value);
        }
      } else if (orig instanceof HTMLTextAreaElement && target instanceof HTMLTextAreaElement) {
        target.value = orig.value;
        target.textContent = orig.value;
      } else if (orig instanceof HTMLSelectElement && target instanceof HTMLSelectElement) {
        target.value = orig.value;
      }
    });

    // Copy any canvas drawings (e.g. Paint app) into cloned canvases
    const srcCanvases = srcRoot.querySelectorAll('canvas');
    const cloneCanvases = cloned.querySelectorAll('canvas');
    srcCanvases.forEach((srcCanvas, idx) => {
      const targetCanvas = cloneCanvases[idx];
      if (!targetCanvas) return;
      try {
        const ctx = targetCanvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(srcCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
        }
      } catch {
        // Ignore tainted canvases if any
      }
    });

    // Mute/pause any cloned videos/audio and replace nested screen mirrors with a crisp indicator
    cloned.querySelectorAll('video, audio').forEach((media) => {
      if (media instanceof HTMLMediaElement) {
        media.muted = true;
        media.autoplay = false;
      }
    });

    cloned.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));

    cloned.querySelectorAll('[data-obs-screen-mirror="true"]').forEach((nested) => {
      const placeholder = document.createElement('div');
      placeholder.className =
        'w-full h-full bg-[#090D16] flex items-center justify-center text-sky-300 text-xs font-medium';
      placeholder.textContent = 'Windows 11 Screen Capture Active';
      nested.replaceWith(placeholder);
    });

    host.replaceChildren(cloned);
  }, []);

  useEffect(() => {
    syncFrame();

    const srcRoot = document.getElementById('win11-desktop-root');
    let rafId = 0;

    const scheduleSync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncFrame);
    };

    const observer = new MutationObserver(scheduleSync);
    if (srcRoot) {
      observer.observe(srcRoot, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    }

    window.addEventListener('input', scheduleSync, true);
    window.addEventListener('resize', scheduleSync);

    // Periodic refresh captures live canvas strokes (Paint) & animations smoothly
    const interval = window.setInterval(scheduleSync, 160);

    return () => {
      observer.disconnect();
      window.removeEventListener('input', scheduleSync, true);
      window.removeEventListener('resize', scheduleSync);
      window.clearInterval(interval);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [syncFrame]);

  if (!hasRoot) {
    return (
      <div className="w-full h-full bg-[#0B172A] flex flex-col items-center justify-center text-slate-200 gap-1.5 text-xs">
        <Monitor className="w-6 h-6 text-sky-400" />
        <span>{fallbackLabel}</span>
      </div>
    );
  }

  const scaledW = scaleMetrics.srcW * scaleMetrics.scale;
  const scaledH = scaleMetrics.srcH * scaleMetrics.scale;

  return (
    <div
      ref={containerRef}
      data-obs-screen-mirror="true"
      className="w-full h-full bg-black overflow-hidden relative flex items-center justify-center pointer-events-none select-none"
      aria-hidden="true"
    >
      <div
        style={{
          width: `${scaledW}px`,
          height: `${scaledH}px`,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          ref={stageHostRef}
          style={{
            width: `${scaleMetrics.srcW}px`,
            height: `${scaleMetrics.srcH}px`,
            transform: `scale(${scaleMetrics.scale})`,
            transformOrigin: 'top left',
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
};
