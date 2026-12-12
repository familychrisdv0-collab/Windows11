import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Disc3, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';

interface SynthTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  accent: string;
  notes: number[];
}

const TRACKS: SynthTrack[] = [
  {
    id: 'lofi',
    title: 'Bloom Midnight Lo-Fi',
    artist: 'Fluent Sessions',
    bpm: 92,
    accent: '#8B5CF6',
    notes: [261.63, 329.63, 392.0, 493.88, 440.0, 349.23, 392.0, 329.63],
  },
  {
    id: 'synthwave',
    title: 'Neon Horizon Drive',
    artist: 'Mica Waves',
    bpm: 118,
    accent: '#0EA5E9',
    notes: [220.0, 261.63, 329.63, 440.0, 392.0, 329.63, 293.66, 329.63],
  },
  {
    id: 'focus',
    title: 'Rainy Window Focus',
    artist: 'Ambient Lab',
    bpm: 78,
    accent: '#10B981',
    notes: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 293.66],
  },
];

export const MusicApp: React.FC = () => {
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(60);
  const [muted, setMuted] = useState(false);
  const [step, setStep] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const track = TRACKS[trackIndex];

  const ensureCtx = useCallback(() => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  useEffect(() => {
    if (!playing) return;
    const intervalMs = Math.round((60 / track.bpm) * 500);
    const id = window.setInterval(() => {
      setStep((prev) => {
        const next = prev + 1;
        if (!muted) {
          const ctx = ensureCtx();
          if (ctx) {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const freq = track.notes[next % track.notes.length];
            osc.type = track.id === 'synthwave' ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            const level = Math.max(0.01, (volume / 100) * 0.14);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(level, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.45);
          }
        }
        return next;
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [ensureCtx, muted, playing, track, volume]);

  const changeTrack = (delta: number) => {
    setTrackIndex((i) => (i + delta + TRACKS.length) % TRACKS.length);
    setStep(0);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-br from-[#161224] via-[#1C1B29] to-[#111827] text-slate-100 select-none">
      {/* Main Area */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[230px_1fr] overflow-hidden">
        {/* Tracklist */}
        <aside className="border-r border-white/10 p-3 space-y-2 bg-black/20 overflow-y-auto">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2">
            Built-in Mixes
          </div>
          {TRACKS.map((item, idx) => {
            const active = idx === trackIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTrackIndex(idx);
                  setStep(0);
                  setPlaying(true);
                }}
                className={`w-full text-left p-2.5 rounded-[8px] transition-colors ${
                  active ? 'bg-white/15 border border-white/15' : 'hover:bg-white/5'
                }`}
              >
                <div className="text-xs font-semibold truncate">{item.title}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {item.artist} · {item.bpm} BPM
                </div>
              </button>
            );
          })}
        </aside>

        {/* Visualizer & Disc */}
        <div className="flex flex-col items-center justify-center p-6 gap-5">
          <div
            className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl border-4 border-white/15 ${
              playing ? 'animate-spin' : ''
            }`}
            style={{
              animationDuration: '6s',
              background: `radial-gradient(circle at center, #111827 20%, ${track.accent} 65%, #0F172A 100%)`,
            }}
          >
            <Disc3 className="w-12 h-12 text-white/90" />
          </div>

          <div className="text-center">
            <h2 className="text-lg font-semibold">{track.title}</h2>
            <p className="text-xs text-slate-400">
              {track.artist} · <span className="tabular-nums">{track.bpm} BPM</span>
            </p>
          </div>

          {/* Animated EQ bars */}
          <div className="flex items-end gap-1.5 h-16 px-4">
            {Array.from({ length: 14 }).map((_, i) => {
              const raw = playing
                ? 25 + Math.abs(Math.sin((step + i * 0.7) * 0.9)) * 75
                : 12 + (i % 4) * 6;
              return (
                <div
                  key={i}
                  className="w-2 rounded-full transition-all duration-150"
                  style={{
                    height: `${Math.round(raw)}%`,
                    backgroundColor: track.accent,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Transport Bar */}
      <div className="shrink-0 flex items-center justify-between gap-4 px-5 py-3 bg-black/40 border-t border-white/10">
        <div className="text-xs text-slate-400 tabular-nums">
          Beat {String(step).padStart(3, '0')}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous track"
            onClick={() => changeTrack(-1)}
            className="p-2 rounded-full hover:bg-white/10 text-slate-200"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => {
              ensureCtx();
              setPlaying((p) => !p);
            }}
            className="w-10 h-10 rounded-full bg-white text-slate-950 hover:bg-slate-200 flex items-center justify-center shadow-md"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            aria-label="Next track"
            onClick={() => changeTrack(1)}
            className="p-2 rounded-full hover:bg-white/10 text-slate-200"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={muted ? 'Unmute' : 'Mute'}
            onClick={() => setMuted((m) => !m)}
            className="p-1.5 rounded hover:bg-white/10"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
            className="w-20 accent-violet-400"
          />
        </div>
      </div>
    </div>
  );
};
