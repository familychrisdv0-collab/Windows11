import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyKeystrokeToValue,
  clamp01,
  detectLaptopDevice,
  hasTabEnterTwoChord,
  normalizeChordKey,
  normalizePairingCode,
  setNativeInputValue,
  type LinkRole,
  type MysteryWsInbound,
  type MysteryWsOutbound,
} from '../utils/mysteryLinkHelpers';

export type MysteryLinkStatus = 'idle' | 'waiting' | 'success' | 'linked';

export interface RemoteCursorState {
  active: boolean;
  xPct: number;
  yPct: number;
}

export interface BigPopupState {
  id: number;
  text: string;
}

interface UseMysteryLinkOptions {
  onAutoCloseMysteryWindow: () => void;
}

function findBestEditableTarget(): HTMLInputElement | HTMLTextAreaElement | null {
  const active = document.activeElement;
  if (
    (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) &&
    !active.disabled &&
    !active.readOnly &&
    active.type !== 'password' &&
    active.getAttribute('data-mystery-bar') !== 'true'
  ) {
    return active;
  }

  const preferredSelectors = [
    'input[aria-label="Address bar"]',
    'input[aria-label="Search apps, settings, and files"]',
    'input[aria-label="Terminal command input"]',
    'textarea',
    'input[type="text"]',
    'input[type="search"]',
    'input:not([type])',
  ];

  for (const selector of preferredSelectors) {
    const candidates = Array.from(document.querySelectorAll(selector));
    for (let i = candidates.length - 1; i >= 0; i -= 1) {
      const el = candidates[i];
      if (
        (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) &&
        !el.disabled &&
        !el.readOnly &&
        el.getAttribute('data-mystery-bar') !== 'true'
      ) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          return el;
        }
      }
    }
  }
  return null;
}

export function useMysteryLink({ onAutoCloseMysteryWindow }: UseMysteryLinkOptions) {
  const [status, setStatus] = useState<MysteryLinkStatus>('idle');
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [pairedCode, setPairedCode] = useState<string | null>(null);
  const [role, setRole] = useState<LinkRole | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLaptop] = useState(() => detectLaptopDevice());

  const [remoteCursor, setRemoteCursor] = useState<RemoteCursorState>({
    active: false,
    xPct: 0.5,
    yPct: 0.85,
  });
  const [remoteCursorSentActive, setRemoteCursorSentActive] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);

  const [remoteKeyboardSentActive, setRemoteKeyboardSentActive] = useState(false);
  const [incomingKeyboardActive, setIncomingKeyboardActive] = useState(false);
  const [incomingTypingHudText, setIncomingTypingHudText] = useState<string | null>(null);

  const [commandBarOpen, setCommandBarOpen] = useState(false);
  const [commandBarText, setCommandBarText] = useState('');
  const [bigPopup, setBigPopup] = useState<BigPopupState | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const statusRef = useRef<MysteryLinkStatus>('idle');
  const remoteCursorSentRef = useRef(false);
  const virtualCursorRef = useRef({ xPct: 0.5, yPct: 0.85 });
  const remoteKeyboardSentRef = useRef(false);
  const commandBarOpenRef = useRef(false);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const chordConsumedRef = useRef(false);
  const lastFocusedInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const popupTimerRef = useRef<number | null>(null);
  const successCloseTimerRef = useRef<number | null>(null);
  const onAutoCloseRef = useRef(onAutoCloseMysteryWindow);

  useEffect(() => {
    onAutoCloseRef.current = onAutoCloseMysteryWindow;
  }, [onAutoCloseMysteryWindow]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    remoteCursorSentRef.current = remoteCursorSentActive;
  }, [remoteCursorSentActive]);

  useEffect(() => {
    remoteKeyboardSentRef.current = remoteKeyboardSentActive;
  }, [remoteKeyboardSentActive]);

  useEffect(() => {
    commandBarOpenRef.current = commandBarOpen;
  }, [commandBarOpen]);

  const sendWs = useCallback((payload: MysteryWsOutbound) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const resetActiveLinkUi = useCallback(() => {
    setRemoteCursor({ active: false, xPct: 0.5, yPct: 0.85 });
    setRemoteCursorSentActive(false);
    setRemoteKeyboardSentActive(false);
    setIncomingKeyboardActive(false);
    setIncomingTypingHudText(null);
    setCommandBarOpen(false);
    setCommandBarText('');
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, []);

  const ensureSocket = useCallback((): Promise<WebSocket> => {
    const existing = wsRef.current;
    if (existing && existing.readyState === WebSocket.OPEN) {
      return Promise.resolve(existing);
    }
    if (existing && existing.readyState === WebSocket.CONNECTING) {
      return new Promise((resolve, reject) => {
        existing.addEventListener('open', () => resolve(existing), { once: true });
        existing.addEventListener('error', () => reject(new Error('WebSocket failed')), {
          once: true,
        });
      });
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/api/link/ws`);
    wsRef.current = ws;

    ws.addEventListener('message', (event) => {
      let msg: MysteryWsInbound;
      try {
        msg = JSON.parse(String(event.data)) as MysteryWsInbound;
      } catch {
        return;
      }

      if (msg.type === 'code-created') {
        setCreatedCode(msg.code);
        setPairedCode(null);
        setError(null);
        setStatus('waiting');
        return;
      }

      if (msg.type === 'join-error') {
        setError(msg.error);
        return;
      }

      if (msg.type === 'paired') {
        setError(null);
        setPairedCode(msg.code);
        setRole(msg.role);
        setStatus('success');
        if (successCloseTimerRef.current) window.clearTimeout(successCloseTimerRef.current);
        successCloseTimerRef.current = window.setTimeout(() => {
          setStatus('linked');
          onAutoCloseRef.current();
        }, 700);
        return;
      }

      if (msg.type === 'peer-disconnected') {
        setStatus('idle');
        setCreatedCode(null);
        setPairedCode(null);
        setRole(null);
        setError('Connected laptop disconnected.');
        resetActiveLinkUi();
        return;
      }

      if (msg.type === 'cursor:move') {
        setRemoteCursor({
          active: msg.active,
          xPct: clamp01(msg.xPct),
          yPct: clamp01(msg.yPct),
        });
        return;
      }

      if (msg.type === 'cursor:click') {
        const x = clamp01(msg.xPct) * window.innerWidth;
        const y = clamp01(msg.yPct) * window.innerHeight;
        const hit = document.elementFromPoint(x, y);
        if (hit instanceof HTMLElement) {
          hit.focus();
          hit.click();
        }
        return;
      }

      if (msg.type === 'keyboard:mode') {
        setIncomingKeyboardActive(msg.active);
        if (msg.active) {
          const target = findBestEditableTarget();
          if (target) {
            target.focus();
            if (typeof msg.initialText === 'string' && msg.initialText.length > 0) {
              setNativeInputValue(target, msg.initialText);
            }
            setIncomingTypingHudText(null);
          } else {
            setIncomingTypingHudText(msg.initialText || '');
          }
        } else {
          setIncomingTypingHudText(null);
        }
        return;
      }

      if (msg.type === 'keyboard:key') {
        const target = findBestEditableTarget();
        if (target) {
          target.focus();
          if (msg.key === 'Enter') {
            target.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }),
            );
            const form = target.closest('form');
            if (form) {
              form.requestSubmit();
            }
          } else {
            const nextVal = applyKeystrokeToValue(target.value, msg.key);
            if (nextVal !== target.value) {
              setNativeInputValue(target, nextVal);
            }
          }
          setIncomingTypingHudText(null);
        } else {
          setIncomingTypingHudText((prev) => {
            const base = prev ?? '';
            if (msg.key === 'Enter') return '';
            return applyKeystrokeToValue(base, msg.key);
          });
        }
        return;
      }

      if (msg.type === 'popup:message') {
        const text = msg.text.trim();
        if (!text) return;
        setBigPopup({ id: Date.now(), text });
        if (popupTimerRef.current) window.clearTimeout(popupTimerRef.current);
        popupTimerRef.current = window.setTimeout(() => {
          setBigPopup(null);
        }, 4500);
      }
    });

    ws.addEventListener('close', () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (statusRef.current !== 'idle') {
        setStatus('idle');
        setCreatedCode(null);
        setPairedCode(null);
        setRole(null);
        resetActiveLinkUi();
      }
    });

    return new Promise((resolve, reject) => {
      ws.addEventListener('open', () => resolve(ws), { once: true });
      ws.addEventListener('error', () => reject(new Error('Could not reach device link server')), {
        once: true,
      });
    });
  }, [resetActiveLinkUi]);

  const createCode = useCallback(async () => {
    setError(null);
    try {
      await ensureSocket();
      sendWs({ type: 'create-code' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed.');
    }
  }, [ensureSocket, sendWs]);

  const useCode = useCallback(
    async (rawCode: string) => {
      setError(null);
      if (!detectLaptopDevice()) {
        setError('Laptop required — Use Code only works on a laptop or desktop computer.');
        return;
      }
      const code = normalizePairingCode(rawCode);
      if (!code) {
        setError('Enter the pairing code first.');
        return;
      }
      try {
        await ensureSocket();
        sendWs({ type: 'join-code', code, isLaptop: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Connection failed.');
      }
    },
    [ensureSocket, sendWs],
  );

  const disconnectLink = useCallback(() => {
    sendWs({ type: 'disconnect-link' });
    setStatus('idle');
    setCreatedCode(null);
    setPairedCode(null);
    setRole(null);
    setError(null);
    resetActiveLinkUi();
  }, [resetActiveLinkUi, sendWs]);

  const submitCommandBarMessage = useCallback(
    (textOverride?: string) => {
      const trimmed = (textOverride ?? commandBarText).trim();
      if (!trimmed) {
        setCommandBarOpen(false);
        return;
      }
      sendWs({ type: 'popup:message', text: trimmed });
      setCommandBarText('');
      setCommandBarOpen(false);
    },
    [commandBarText, sendWs],
  );

  const requestSteerPointerLock = useCallback(() => {
    if (statusRef.current !== 'linked') return;
    document.documentElement.requestPointerLock?.();
  }, []);

  // Track last focused input for Tab+Enter+2 text transfer
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (
        (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
        !target.disabled &&
        !target.readOnly &&
        target.type !== 'password' &&
        target.getAttribute('data-mystery-bar') !== 'true'
      ) {
        lastFocusedInputRef.current = target;
      }
    };
    document.addEventListener('focusin', onFocusIn, true);
    return () => document.removeEventListener('focusin', onFocusIn, true);
  }, []);

  // Pointer lock state listener
  useEffect(() => {
    const onLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setPointerLocked(locked);
      if (!locked && remoteCursorSentRef.current) {
        setRemoteCursorSentActive(false);
        sendWs({ type: 'cursor:move', xPct: virtualCursorRef.current.xPct, yPct: 1, active: false });
      }
    };
    document.addEventListener('pointerlockchange', onLockChange);
    return () => document.removeEventListener('pointerlockchange', onLockChange);
  }, [sendWs]);

  // Global mouse edge-crossing & pointer-lock steering while linked
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (statusRef.current !== 'linked') return;

      if (document.pointerLockElement) {
        const nextX = clamp01(virtualCursorRef.current.xPct + e.movementX / Math.max(1, window.innerWidth));
        const rawY = virtualCursorRef.current.yPct + e.movementY / Math.max(1, window.innerHeight);
        if (rawY > 1.03) {
          document.exitPointerLock?.();
          setRemoteCursorSentActive(false);
          sendWs({ type: 'cursor:move', xPct: nextX, yPct: 1, active: false });
          return;
        }
        const nextY = clamp01(rawY);
        virtualCursorRef.current = { xPct: nextX, yPct: nextY };
        sendWs({ type: 'cursor:move', xPct: nextX, yPct: nextY, active: true });
        return;
      }

      const xPct = clamp01(e.clientX / Math.max(1, window.innerWidth));
      if (e.clientY <= 6) {
        const yPct = 0.85;
        virtualCursorRef.current = { xPct, yPct };
        if (!remoteCursorSentRef.current) {
          setRemoteCursorSentActive(true);
        }
        sendWs({ type: 'cursor:move', xPct, yPct, active: true });
      } else if (remoteCursorSentRef.current && e.clientY <= 40) {
        const yPct = clamp01(0.45 + (e.clientY / 40) * 0.5);
        virtualCursorRef.current = { xPct, yPct };
        sendWs({ type: 'cursor:move', xPct, yPct, active: true });
      } else if (remoteCursorSentRef.current && e.clientY > 44) {
        setRemoteCursorSentActive(false);
        sendWs({ type: 'cursor:move', xPct, yPct: 1, active: false });
      }
    };

    const onMouseLeave = (e: MouseEvent) => {
      if (statusRef.current !== 'linked' || document.pointerLockElement) return;
      if (e.clientY <= 24) {
        const xPct = clamp01(e.clientX / Math.max(1, window.innerWidth));
        virtualCursorRef.current = { xPct, yPct: 0.82 };
        setRemoteCursorSentActive(true);
        sendWs({ type: 'cursor:move', xPct, yPct: 0.82, active: true });
      }
    };

    const onMouseDown = () => {
      if (statusRef.current !== 'linked') return;
      if (document.pointerLockElement && remoteCursorSentRef.current) {
        sendWs({
          type: 'cursor:click',
          xPct: virtualCursorRef.current.xPct,
          yPct: virtualCursorRef.current.yPct,
        });
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [sendWs]);

  // Global keyboard shortcuts: Tab+Enter+2 remote typing & Ctrl+2 bottom command bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (statusRef.current !== 'linked') return;

      // Ctrl+2 opens bottom command bar (even while remote typing is active)
      if (e.ctrlKey && !e.altKey && (e.key === '2' || e.code === 'Digit2')) {
        e.preventDefault();
        e.stopPropagation();
        setCommandBarOpen((prev) => !prev);
        return;
      }

      // Close command bar or dismiss big popup on Escape
      if (e.key === 'Escape') {
        if (commandBarOpenRef.current) {
          setCommandBarOpen(false);
          return;
        }
        if (remoteKeyboardSentRef.current) {
          setRemoteKeyboardSentActive(false);
          sendWs({ type: 'keyboard:mode', active: false });
          return;
        }
        setBigPopup(null);
      }

      // Track Tab + Enter + 2 chord
      const normalized = normalizeChordKey(e.key, e.code);
      if (normalized === 'Tab' || normalized === 'Enter' || normalized === '2') {
        pressedKeysRef.current.add(normalized);
        // Prevent Tab from moving focus while Enter or 2 is also held
        if (
          normalized === 'Tab' &&
          (pressedKeysRef.current.has('Enter') || pressedKeysRef.current.has('2'))
        ) {
          e.preventDefault();
        }
        if (hasTabEnterTwoChord(pressedKeysRef.current)) {
          e.preventDefault();
          e.stopPropagation();
          if (!chordConsumedRef.current) {
            chordConsumedRef.current = true;
            const nextActive = !remoteKeyboardSentRef.current;
            setRemoteKeyboardSentActive(nextActive);
            const focusedText =
              nextActive && lastFocusedInputRef.current
                ? lastFocusedInputRef.current.value
                : undefined;
            sendWs({
              type: 'keyboard:mode',
              active: nextActive,
              ...(focusedText ? { initialText: focusedText } : {}),
            });
          }
          return;
        }
      }

      // Forward typing when Remote Keyboard Mode is switched to the other device
      if (remoteKeyboardSentRef.current && !commandBarOpenRef.current) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (normalized === 'Tab') return;
        if (
          e.key.length === 1 ||
          e.key === 'Backspace' ||
          e.key === 'Enter' ||
          e.key === ' '
        ) {
          e.preventDefault();
          e.stopPropagation();
          sendWs({ type: 'keyboard:key', key: e.key, code: e.code });
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const normalized = normalizeChordKey(e.key, e.code);
      if (normalized === 'Tab' || normalized === 'Enter' || normalized === '2') {
        pressedKeysRef.current.delete(normalized);
        if (!hasTabEnterTwoChord(pressedKeysRef.current)) {
          chordConsumedRef.current = false;
        }
      }
    };

    const onBlur = () => {
      pressedKeysRef.current.clear();
      chordConsumedRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [sendWs]);

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) window.clearTimeout(popupTimerRef.current);
      if (successCloseTimerRef.current) window.clearTimeout(successCloseTimerRef.current);
      wsRef.current?.close();
    };
  }, []);

  return {
    status,
    createdCode,
    pairedCode,
    role,
    error,
    isLaptop,
    remoteCursor,
    remoteCursorSentActive,
    pointerLocked,
    remoteKeyboardSentActive,
    incomingKeyboardActive,
    incomingTypingHudText,
    commandBarOpen,
    commandBarText,
    bigPopup,
    setCommandBarText,
    setCommandBarOpen,
    setBigPopup,
    createCode,
    useCode,
    disconnectLink,
    submitCommandBarMessage,
    requestSteerPointerLock,
  };
}
