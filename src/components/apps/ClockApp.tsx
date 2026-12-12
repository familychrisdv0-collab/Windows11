import React, { useEffect, useState } from 'react';
import { Clock, Flag, Globe, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { playWindowsStartupSound } from '../../utils/winSound';

type ClockTab = 'timer' | 'stopwatch' | 'world';

const WORLD_CITIES = [
  { city: 'Las Vegas', zone: 'America/Los_Angeles', label: 'PST · Local' },
  { city: 'New York', zone: 'America/New_York', label: 'EST · +3h' },
  { city: 'London', zone: 'Europe/London', label: 'GMT · +8h' },
  { city: 'Tokyo', zone: 'Asia/Tokyo', label: 'JST · +17h' },
];

export const ClockApp: React.FC = () => {
  const [tab, setTab] = useState<ClockTab>('timer');

  // Timer state
  const [durationSec, setDurationSec] = useState(300);
  const [remainingSec, setRemainingSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // Stopwatch state
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  // World clock tick
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playWindowsStartupSound(70);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!swRunning) return;
    const start = performance.now() - swMs;
    const id = window.setInterval(() => {
      setSwMs(performance.now() - start);
    }, 50);
    return () => window.clearInterval(id);
  }, [swRunning]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatSw = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const pct = durationSec > 0 ? (remainingSec / durationSec) * 100 : 0;

  return (
    <div className="flex-1 min-h-0 flex bg-[#F5F7FA] dark:bg-[#1E1E1E] text-slate-900 dark:text-slate-100">
      <aside className="w-40 shrink-0 border-r border-black/5 dark:border-white/5 p-3 space-y-1 bg-[#EFF3F8]/80 dark:bg-[#232323]">
        {[
          { id: 'timer' as const, label: 'Focus Timer', icon: <Timer className="w-4 h-4" /> },
          { id: 'stopwatch' as const, label: 'Stopwatch', icon: <Clock className="w-4 h-4" /> },
          { id: 'world' as const, label: 'World Clock', icon: <Globe className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[6px] text-xs font-medium transition-colors text-left ${
              tab === item.id
                ? 'bg-white dark:bg-white/10 text-[#0067C0] dark:text-[#60CDFF] shadow-2xs'
                : 'text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </aside>

      <div className="flex-1 min-w-0 p-6 overflow-y-auto flex flex-col items-center justify-center">
        {tab === 'timer' && (
          <div className="w-full max-w-sm text-center space-y-6">
            <div className="relative w-52 h-52 mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-white/10"
                  strokeWidth="8"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#0067C0"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={(2 * Math.PI * 52 * (100 - pct)) / 100}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl font-semibold tabular-nums">{formatTimer(remainingSec)}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {remainingSec === 0 ? 'Time is up' : timerRunning ? 'Running' : 'Ready'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              {[60, 300, 600, 900].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setDurationSec(sec);
                    setRemainingSec(sec);
                  }}
                  className={`px-3 py-1.5 rounded-[6px] text-xs font-medium border transition-colors ${
                    durationSec === sec
                      ? 'border-[#0067C0] bg-blue-50 dark:bg-blue-500/15 text-[#0067C0] dark:text-[#60CDFF]'
                      : 'border-slate-300 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {sec / 60}m
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                className="px-6 py-2.5 rounded-[8px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-semibold flex items-center gap-2 transition-colors"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timerRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setRemainingSec(durationSec);
                }}
                className="p-2.5 rounded-[8px] border border-slate-300 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'stopwatch' && (
          <div className="w-full max-w-md space-y-5 text-center">
            <div className="text-5xl font-semibold tabular-nums tracking-tight">
              {formatSw(swMs)}
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSwRunning((v) => !v)}
                className="px-6 py-2.5 rounded-[8px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-semibold flex items-center gap-2"
              >
                {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{swRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                disabled={!swRunning}
                onClick={() => setLaps((prev) => [swMs, ...prev])}
                className="px-4 py-2.5 rounded-[8px] border border-slate-300 dark:border-white/15 disabled:opacity-40 text-xs font-medium flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Lap</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
                className="p-2.5 rounded-[8px] border border-slate-300 dark:border-white/15"
                aria-label="Reset stopwatch"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {laps.length > 0 && (
              <div className="max-h-40 overflow-y-auto rounded-[8px] bg-white dark:bg-[#282828] border border-black/5 dark:border-white/10 divide-y divide-black/5 dark:divide-white/5 text-xs">
                {laps.map((lap, idx) => (
                  <div key={idx} className="px-4 py-2 flex items-center justify-between tabular-nums">
                    <span className="text-slate-500">Lap {laps.length - idx}</span>
                    <span className="font-medium">{formatSw(lap)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'world' && (
          <div className="w-full max-w-lg grid grid-cols-1 sm:grid-cols-2 gap-3">
            {WORLD_CITIES.map((c) => {
              const t = now.toLocaleTimeString([], {
                timeZone: c.zone,
                hour: 'numeric',
                minute: '2-digit',
              });
              return (
                <div
                  key={c.city}
                  className="p-4 rounded-[10px] bg-white dark:bg-[#282828] border border-black/5 dark:border-white/10 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-semibold">{c.city}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{c.label}</div>
                  </div>
                  <div className="text-lg font-semibold tabular-nums">{t}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
