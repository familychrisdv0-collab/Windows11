import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';

interface CalendarEvent {
  id: string;
  dateKey: string;
  title: string;
  time: string;
  color: string;
}

const CAL_STORAGE_KEY = 'win11_calendar_v1';

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const CalendarApp: React.FC = () => {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [viewDate, setViewDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    try {
      const raw = localStorage.getItem(CAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'evt-today',
        dateKey: todayKey,
        title: 'Live OBS Stream Session',
        time: '16:00',
        color: '#0067C0',
      },
    ];
  });
  const [draftTitle, setDraftTitle] = useState('');
  const [draftTime, setDraftTime] = useState('14:00');
  const [draftColor, setDraftColor] = useState('#0067C0');

  useEffect(() => {
    try {
      localStorage.setItem(CAL_STORAGE_KEY, JSON.stringify(events));
    } catch {
      // ignore storage errors
    }
  }, [events]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ day: number | null; key: string }> = [];
  for (let i = 0; i < firstDayOffset; i++) {
    cells.push({ day: null, key: `blank-${i}` });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, key });
  }

  const monthLabel = viewDate.toLocaleDateString([], { month: 'long', year: 'numeric' });
  const dayEvents = events.filter((e) => e.dateKey === selectedKey);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draftTitle.trim();
    if (!clean) return;
    setEvents((prev) => [
      ...prev,
      {
        id: `evt_${Date.now()}`,
        dateKey: selectedKey,
        title: clean,
        time: draftTime,
        color: draftColor,
      },
    ]);
    setDraftTitle('');
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[1fr_270px] bg-[#F5F7FA] dark:bg-[#1E1E1E] text-slate-900 dark:text-slate-100">
      {/* Month Grid */}
      <div className="flex flex-col p-4 overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
            <h2 className="text-base font-semibold">{monthLabel}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelectedKey(todayKey);
              }}
              className="px-2.5 py-1 rounded-[5px] bg-black/5 dark:bg-white/10 hover:bg-black/10 text-xs font-medium"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="p-1.5 rounded-[5px] bg-black/5 dark:bg-white/10 hover:bg-black/10"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="p-1.5 rounded-[5px] bg-black/5 dark:bg-white/10 hover:bg-black/10"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 flex-1 auto-rows-fr">
          {cells.map((c) => {
            if (!c.day) return <div key={c.key} />;
            const isSelected = c.key === selectedKey;
            const isToday = c.key === todayKey;
            const cellEvents = events.filter((e) => e.dateKey === c.key);

            return (
              <button
                key={c.key}
                type="button"
                onClick={() => setSelectedKey(c.key)}
                className={`min-h-[58px] p-1.5 rounded-[6px] flex flex-col items-start justify-between border text-left transition-colors ${
                  isSelected
                    ? 'bg-[#0067C0]/15 border-[#0067C0] dark:border-[#60CDFF]'
                    : 'bg-white/80 dark:bg-[#262626] border-black/5 dark:border-white/5 hover:bg-white dark:hover:bg-[#2F2F2F]'
                }`}
              >
                <span
                  className={`text-xs tabular-nums font-medium w-6 h-6 rounded-full flex items-center justify-center ${
                    isToday ? 'bg-[#0067C0] text-white font-semibold' : ''
                  }`}
                >
                  {c.day}
                </span>
                {cellEvents.length > 0 && (
                  <div className="flex gap-1 flex-wrap">
                    {cellEvents.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: ev.color }}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Agenda */}
      <aside className="border-l border-black/5 dark:border-white/10 p-4 bg-white/70 dark:bg-[#242424] flex flex-col gap-4 overflow-y-auto">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Agenda
          </div>
          <div className="text-sm font-semibold tabular-nums mt-0.5">{selectedKey}</div>
        </div>

        <form onSubmit={handleAddEvent} className="space-y-2">
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder="Event title..."
            className="w-full px-3 py-1.5 rounded-[6px] bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={draftTime}
              onChange={(e) => setDraftTime(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-[6px] bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 text-xs tabular-nums"
            />
            <div className="flex items-center gap-1">
              {['#0067C0', '#10B981', '#F43F5E'].map((col) => (
                <button
                  key={col}
                  type="button"
                  aria-label={`Color ${col}`}
                  onClick={() => setDraftColor(col)}
                  className={`w-4 h-4 rounded-full border-2 ${
                    draftColor === col ? 'border-slate-900 dark:border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-[6px] bg-[#0067C0] hover:bg-[#1975C8] text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Event</span>
          </button>
        </form>

        <div className="space-y-2 flex-1">
          {dayEvents.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400">No events scheduled.</div>
          ) : (
            dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center gap-2.5 p-2.5 rounded-[8px] bg-white dark:bg-[#2C2C2C] border border-black/5 dark:border-white/10"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: ev.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate">{ev.title}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {ev.time}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Delete event"
                  onClick={() => setEvents((prev) => prev.filter((e) => e.id !== ev.id))}
                  className="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
