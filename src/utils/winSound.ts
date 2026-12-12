export interface ChimeNote {
  freq: number;
  startSec: number;
  durationSec: number;
  gain: number;
}

// Warm glassy ascending Windows 11 style chime chord (F#4 -> B4 -> C#5 -> F#5 shimmer)
export const WINDOWS_11_CHIME_NOTES: ChimeNote[] = [
  { freq: 369.99, startSec: 0.0, durationSec: 1.45, gain: 0.24 }, // F#4
  { freq: 493.88, startSec: 0.16, durationSec: 1.5, gain: 0.22 }, // B4
  { freq: 554.37, startSec: 0.34, durationSec: 1.55, gain: 0.2 }, // C#5
  { freq: 739.99, startSec: 0.56, durationSec: 1.85, gain: 0.22 }, // F#5
  { freq: 246.94, startSec: 0.16, durationSec: 1.75, gain: 0.14 }, // B3 warm sub
];

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctx();
  }
  return sharedAudioCtx;
}

export function primeStartupAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

export function playWindowsStartupSound(volumePercent = 75): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  const masterLevel = Math.max(0, Math.min(1, volumePercent / 100)) * 0.42;
  if (masterLevel <= 0.001) return false;

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime + 0.02;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(masterLevel, now);
  masterGain.connect(ctx.destination);

  for (const note of WINDOWS_11_CHIME_NOTES) {
    const t0 = now + note.startSec;
    const tEnd = t0 + note.durationSec;

    // Soft glass Rhodes fundamental + 2nd harmonic
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(note.freq, t0);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(note.freq * 2, t0);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t0);
    filter.frequency.exponentialRampToValueAtTime(680, tEnd);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, t0);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(note.gain, t0 + 0.035);
    env.gain.exponentialRampToValueAtTime(note.gain * 0.45, t0 + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(tEnd + 0.04);
    osc2.stop(tEnd + 0.04);
  }

  return true;
}
