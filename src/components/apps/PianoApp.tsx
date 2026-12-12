import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';

type SynthWave = 'sine' | 'triangle' | 'sawtooth' | 'square';

interface PianoKeyDef {
  note: string;
  semiOffset: number;
  isSharp: boolean;
  keyHint: string;
}

const KEYS: PianoKeyDef[] = [
  { note: 'C', semiOffset: 0, isSharp: false, keyHint: 'A' },
  { note: 'C#', semiOffset: 1, isSharp: true, keyHint: 'W' },
  { note: 'D', semiOffset: 2, isSharp: false, keyHint: 'S' },
  { note: 'D#', semiOffset: 3, isSharp: true, keyHint: 'E' },
  { note: 'E', semiOffset: 4, isSharp: false, keyHint: 'D' },
  { note: 'F', semiOffset: 5, isSharp: false, keyHint: 'F' },
  { note: 'F#', semiOffset: 6, isSharp: true, keyHint: 'T' },
  { note: 'G', semiOffset: 7, isSharp: false, keyHint: 'G' },
  { note: 'G#', semiOffset: 8, isSharp: true, keyHint: 'Y' },
  { note: 'A', semiOffset: 9, isSharp: false, keyHint: 'H' },
  { note: 'A#', semiOffset: 10, isSharp: true, keyHint: 'U' },
  { note: 'B', semiOffset: 11, isSharp: false, keyHint: 'J' },
  { note: 'C5', semiOffset: 12, isSharp: false, keyHint: 'K' },
  { note: 'C#5', semiOffset: 13, isSharp: true, keyHint: 'O' },
  { note: 'D5', semiOffset: 14, isSharp: false, keyHint: 'L' },
  { note: 'D#5', semiOffset: 15, isSharp: true, keyHint: 'P' },
  { note: 'E5', semiOffset: 16, isSharp: false, keyHint: ';' },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export const PianoApp: React.FC = () => {
  const [octave, setOctave] = useState(4);
  const [wave, setWave] = useState<SynthWave>('triangle');
  const [volume, setVolume] = useState(65);
  const [sustain, setSustain] = useState(true);
  const [activeOffsets, setActiveOffsets] = useState<number[]>([]);
  const [lastNote, setLastNote] = useState('Click keys or press A–L');

  const ctxRef = useRef<AudioContext | null>(null);

  const ensureAudio = useCallback(() => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const triggerNote = useCallback(
    (key: PianoKeyDef) => {
      const midi = (octave + 1) * 12 + key.semiOffset;
      const freq = midiToFreq(midi);
      const label = `${key.note.replace('5', '')}${octave + (key.semiOffset >= 12 ? 1 : 0)}`;
      setLastNote(`${label} (${freq.toFixed(1)} Hz)`);
      setActiveOffsets((prev) => [...new Set([...prev, key.semiOffset])]);

      const ctx = ensureAudio();
      if (ctx) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave;
        osc.frequency.setValueAtTime(freq, now);

        const peak = Math.max(0.02, (volume / 100) * 0.25);
        const release = sustain ? 0.95 : 0.28;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + release);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + release + 0.05);
      }

      window.setTimeout(() => {
        setActiveOffsets((prev) => prev.filter((o) => o !== key.semiOffset));
      }, 220);
    },
    [ensureAudio, octave, sustain, volume, wave],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const pressed = e.key.toUpperCase();
      const match = KEYS.find((k) => k.keyHint === pressed);
      if (match) {
        triggerNote(match);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerNote]);

  const whiteKeys = KEYS.filter((k) => !k.isSharp);
  const sharpKeys = KEYS.filter((k) => k.isSharp);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#141824] text-slate-100 select-none">
      {/* Top Synth Rack */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#1B2233] border-b border-white/10">
        <div>
          <div className="text-xs font-semibold text-sky-400">SYNTH STUDIO</div>
          <div className="text-[11px] text-slate-400 tabular-nums">{lastNote}</div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-black/30 p-1 rounded-[6px] border border-white/10">
            {(['sine', 'triangle', 'sawtooth', 'square'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWave(w)}
                className={`px-2 py-1 rounded-[4px] text-[11px] capitalize ${
                  wave === w ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-black/30 px-2 py-1 rounded-[6px] border border-white/10 text-xs">
            <span className="text-slate-400 text-[11px]">Oct</span>
            {[3, 4, 5].map((oct) => (
              <button
                key={oct}
                type="button"
                onClick={() => setOctave(oct)}
                className={`px-2 py-0.5 rounded-[4px] text-[11px] tabular-nums ${
                  octave === oct ? 'bg-sky-500 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {oct}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSustain((s) => !s)}
            className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium border ${
              sustain
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            Sustain {sustain ? 'On' : 'Off'}
          </button>

          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <Volume2 className="w-3.5 h-3.5 text-sky-400" />
            <input
              type="range"
              min={10}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-16 accent-sky-400"
            />
          </label>
        </div>
      </div>

      {/* Piano Keybed */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-5 overflow-auto">
        <div className="relative w-full max-w-[660px] h-64 rounded-[12px] bg-[#0B0E17] p-3 border border-white/10 shadow-2xl">
          <div className="relative flex h-full gap-1">
            {whiteKeys.map((wk) => {
              const active = activeOffsets.includes(wk.semiOffset);
              return (
                <button
                  key={wk.semiOffset}
                  type="button"
                  onMouseDown={() => triggerNote(wk)}
                  className={`flex-1 h-full rounded-b-[7px] rounded-t-[3px] flex flex-col justify-end items-center pb-3 transition-transform border ${
                    active
                      ? 'bg-sky-200 border-sky-400 translate-y-[2px]'
                      : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-900'
                  }`}
                >
                  <span className="text-xs font-bold text-slate-800">{wk.note}</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">{wk.keyHint}</span>
                </button>
              );
            })}

            {/* Overlay sharp keys */}
            {sharpKeys.map((sk) => {
              const whiteBeforeCount = whiteKeys.filter((wk) => wk.semiOffset < sk.semiOffset).length;
              const leftPct = (whiteBeforeCount / whiteKeys.length) * 100;
              const active = activeOffsets.includes(sk.semiOffset);
              return (
                <button
                  key={sk.semiOffset}
                  type="button"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    triggerNote(sk);
                  }}
                  style={{ left: `calc(${leftPct}% - 3%)` }}
                  className={`absolute top-0 w-[6%] h-[60%] z-10 rounded-b-[6px] flex flex-col justify-end items-center pb-2 transition-colors border ${
                    active
                      ? 'bg-sky-500 border-sky-300 text-slate-950'
                      : 'bg-[#181C26] hover:bg-[#272D3C] border-black text-slate-200'
                  }`}
                >
                  <span className="text-[9px] font-semibold">{sk.note.replace('5', '')}</span>
                  <span className="text-[9px] text-slate-400">{sk.keyHint}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
