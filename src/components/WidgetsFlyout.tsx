import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CloudSun, Search, Wifi } from 'lucide-react';
import type { AppId, StoreAppId, UserProfile } from '../types/os';
import { STORE_APPS } from '../data/storeApps';
import { getAppIcon } from './WinIcons';

interface WidgetsFlyoutProps {
  open: boolean;
  profile: UserProfile;
  installedApps: StoreAppId[];
  onClose: () => void;
  onLaunchApp: (appId: AppId, initialSection?: string, initialUrl?: string) => void;
}

export const WidgetsFlyout: React.FC<WidgetsFlyoutProps> = ({
  open,
  profile,
  installedApps,
  onClose,
  onLaunchApp,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [webSearch, setWebSearch] = useState('');

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || 'Guest';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = webSearch.trim();
    if (!q) return;
    onClose();
    onLaunchApp('edge', undefined, q);
    setWebSearch('');
  };

  const quickApps: Array<{ id: AppId; label: string; sub: string }> = [
    { id: 'edge', label: 'Microsoft Edge', sub: 'Ultraviolet Browser' },
    { id: 'calculator', label: 'Calculator', sub: 'Standard' },
    { id: 'notepad', label: 'Notepad', sub: 'Quick Notes' },
    { id: 'terminal', label: 'Terminal', sub: 'PowerShell' },
    ...installedApps
      .map((id) => STORE_APPS.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .map((a) => ({ id: a.id as AppId, label: a.name, sub: a.category })),
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          role="dialog"
          aria-label="Widgets board"
          initial={{ opacity: 0, x: -320, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -320, transition: { duration: 0.16, ease: 'easeIn' } }}
          transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }}
          className="fixed top-3 bottom-14 left-3 w-[min(420px,calc(100vw-24px))] rounded-[12px] win11-mica-window shadow-[0_24px_64px_rgba(0,0,0,0.34)] z-[945] p-5 overflow-y-auto flex flex-col gap-4 text-slate-900 dark:text-slate-100"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-semibold tabular-nums leading-tight">{timeStr}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">{dateStr}</div>
            </div>
            <div className="flex items-center gap-2">
              <img
                src={profile.avatarUrl}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-black/10 dark:border-white/10"
              />
            </div>
          </div>

          <form onSubmit={handleSearch} className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-500 dark:text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              aria-label="Search the web with Edge"
              value={webSearch}
              onChange={(e) => setWebSearch(e.target.value)}
              placeholder="Search the web with Ultraviolet Edge"
              className="w-full pl-10 pr-4 py-2 rounded-full bg-white/90 dark:bg-[#2B2B2B] border border-black/10 dark:border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
            />
          </form>

          {/* Weather & Network cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-[10px] bg-gradient-to-br from-[#2B88D8] to-[#005A9E] text-white space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium opacity-90">Las Vegas</span>
                <CloudSun className="w-4 h-4" />
              </div>
              <div className="text-2xl font-semibold tabular-nums">72°F</div>
              <div className="text-[11px] text-blue-100">Mostly sunny · H:76° L:58°</div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchApp('settings', 'network');
              }}
              className="p-3.5 rounded-[10px] bg-white/85 dark:bg-[#2B2B2B] border border-black/5 dark:border-white/10 text-left space-y-2 hover:bg-white dark:hover:bg-[#323232] transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold truncate">0250-WIFI</span>
                <Wifi className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF] shrink-0" />
              </div>
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Connected
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Managed policy network
              </div>
            </button>
          </div>

          {/* Quick Launch Apps */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Quick Launch
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {quickApps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onLaunchApp(item.id);
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-[8px] bg-white/80 dark:bg-[#2B2B2B] border border-black/5 dark:border-white/10 hover:bg-white dark:hover:bg-[#323232] transition-colors text-left"
                >
                  {getAppIcon(item.id, 'w-7 h-7 shrink-0')}
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{item.label}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {item.sub}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
