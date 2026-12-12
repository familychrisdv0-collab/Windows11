import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Moon, Settings, ShieldAlert, Sun, Volume2, Wifi } from 'lucide-react';
import { WIFI_NETWORKS } from '../data/storeApps';
import type { ThemeMode } from '../types/os';

interface QuickSettingsFlyoutProps {
  open: boolean;
  theme: ThemeMode;
  brightness: number;
  volume: number;
  onChangeBrightness: (v: number) => void;
  onChangeVolume: (v: number) => void;
  onToggleTheme: () => void;
  onOpenSettings: (section: string) => void;
}

export const QuickSettingsFlyout: React.FC<QuickSettingsFlyoutProps> = ({
  open,
  theme,
  brightness,
  volume,
  onChangeBrightness,
  onChangeVolume,
  onToggleTheme,
  onOpenSettings,
}) => {
  const [showWifiList, setShowWifiList] = useState(false);
  const [adminLockedNotice, setAdminLockedNotice] = useState(false);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Quick settings"
          initial={{ opacity: 0.5, y: 64, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 56, scale: 0.98, transition: { duration: 0.14, ease: 'easeIn' } }}
          transition={{ type: 'spring', stiffness: 400, damping: 32, mass: 0.85 }}
          className="fixed bottom-14 right-3 w-[340px] rounded-[12px] bg-[#F2F6FA]/95 dark:bg-[#242424]/95 backdrop-blur-3xl border border-white/60 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.3)] z-[950] p-4 space-y-4 text-slate-900 dark:text-slate-100"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowWifiList((v) => !v)}
              className="flex items-center justify-between px-3 py-3 rounded-[8px] bg-[#0067C0] text-white text-left transition-all hover:bg-[#005BA6] active:scale-95"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Wifi className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">0250-WIFI</div>
                  <div className="text-[10px] text-blue-100 truncate">Connected</div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex items-center gap-2.5 px-3 py-3 rounded-[8px] bg-white/80 dark:bg-white/10 border border-slate-200/70 dark:border-white/10 hover:bg-white dark:hover:bg-white/15 active:scale-95 transition-all text-left"
            >
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-sky-400 shrink-0" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  Switch theme
                </div>
              </div>
            </button>
          </div>

          <AnimatePresence>
            {showWifiList && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: [0.62, 0, 0.32, 1] }}
                className="overflow-hidden"
              >
                <div className="rounded-[8px] bg-white/80 dark:bg-black/25 border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 px-1">
                    Available networks
                  </div>
                  {WIFI_NETWORKS.map((net) => (
                    <button
                      key={net.ssid}
                      type="button"
                      onClick={() => setAdminLockedNotice(true)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-[6px] text-xs transition-colors ${
                        net.connected
                          ? 'bg-blue-50 dark:bg-blue-500/20 text-[#0067C0] dark:text-[#60CDFF] font-semibold'
                          : 'hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Wifi className="w-3.5 h-3.5" />
                        {net.ssid}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {net.connected ? 'Connected' : 'Switch'}
                      </span>
                    </button>
                  ))}

                  {adminLockedNotice && (
                    <motion.div
                      role="alert"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 flex items-start gap-2 p-2.5 rounded-[6px] bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/50 text-[11px] text-amber-900 dark:text-amber-200"
                    >
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <span>Your administrator doesn&apos;t let you change the Wi-Fi.</span>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-3 text-xs">
              <Sun className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
              <input
                type="range"
                aria-label="Screen brightness"
                min={60}
                max={100}
                value={brightness}
                onChange={(e) => onChangeBrightness(Number(e.target.value))}
                className="w-full accent-[#0067C0]"
              />
              <span className="w-8 text-right tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                {brightness}%
              </span>
            </label>
            <label className="flex items-center gap-3 text-xs">
              <Volume2 className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
              <input
                type="range"
                aria-label="System volume"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                className="w-full accent-[#0067C0]"
              />
              <span className="w-8 text-right tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                {volume}%
              </span>
            </label>
          </div>

          <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Connected to 0250-WIFI
            </span>
            <button
              type="button"
              onClick={() => onOpenSettings('network')}
              aria-label="Open Network Settings"
              className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 active:scale-90 text-slate-700 dark:text-slate-200 transition-all"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
