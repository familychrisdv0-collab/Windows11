export type LinkRole = 'host' | 'guest';

export type MysteryWsInbound =
  | { type: 'code-created'; code: string }
  | { type: 'join-error'; error: string }
  | { type: 'paired'; code: string; role: LinkRole }
  | { type: 'cursor:move'; xPct: number; yPct: number; active: boolean }
  | { type: 'cursor:click'; xPct: number; yPct: number }
  | { type: 'keyboard:mode'; active: boolean; initialText?: string }
  | { type: 'keyboard:key'; key: string; code: string }
  | { type: 'popup:message'; text: string }
  | { type: 'peer-disconnected' };

export type MysteryWsOutbound =
  | { type: 'create-code' }
  | { type: 'join-code'; code: string; isLaptop: boolean }
  | { type: 'cursor:move'; xPct: number; yPct: number; active: boolean }
  | { type: 'cursor:click'; xPct: number; yPct: number }
  | { type: 'keyboard:mode'; active: boolean; initialText?: string }
  | { type: 'keyboard:key'; key: string; code: string }
  | { type: 'popup:message'; text: string }
  | { type: 'disconnect-link' };

export const MYSTERY_STORE_PIN = '2117';

export function normalizePairingCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12);
}

export function detectLaptopDevice(params?: {
  userAgent?: string;
  innerWidth?: number;
  maxTouchPoints?: number;
}): boolean {
  const ua =
    params?.userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : 'Mozilla/5.0');
  const width =
    params?.innerWidth ??
    (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const touchPoints =
    params?.maxTouchPoints ??
    (typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0);

  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) {
    return false;
  }
  // iPadOS Safari spoofing Macintosh UA exposes multi-touch points > 1
  if (/Macintosh/i.test(ua) && touchPoints > 1) {
    return false;
  }
  if (width < 768) {
    return false;
  }
  return true;
}

export function normalizeChordKey(key: string, code?: string): string {
  if (code === 'Digit2' || code === 'Numpad2' || key === '2') return '2';
  if (key === 'Tab' || code === 'Tab') return 'Tab';
  if (key === 'Enter' || code === 'Enter' || code === 'NumpadEnter') return 'Enter';
  return key;
}

export function hasTabEnterTwoChord(pressed: ReadonlySet<string>): boolean {
  return pressed.has('Tab') && pressed.has('Enter') && pressed.has('2');
}

export function applyKeystrokeToValue(current: string, key: string): string {
  if (key === 'Backspace') {
    return current.slice(0, -1);
  }
  if (key === ' ') {
    return `${current} `;
  }
  if (key.length === 1) {
    return `${current}${key}`;
  }
  return current;
}

export function setNativeInputValue(
  el: HTMLInputElement | HTMLTextAreaElement,
  nextValue: string,
): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, nextValue);
  } else {
    el.value = nextValue;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

export function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0.5;
  return Math.max(0, Math.min(1, val));
}
