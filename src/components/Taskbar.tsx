import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { BatteryFull, ChevronUp, Volume2, Wifi } from 'lucide-react';
import type { AppId, StoreAppId, WindowInstance } from '../types/os';
import { getAppIcon, SearchFluentIcon, WidgetTileIcon, WindowsLogoIcon } from './WinIcons';

interface TaskbarProps {
  windows: WindowInstance[];
  activeWindowId: string | null;
  installedApps: StoreAppId[];
  startMenuOpen: boolean;
  widgetsOpen: boolean;
  quickSettingsOpen: boolean;
  onToggleStartMenu: () => void;
  onToggleWidgets: () => void;
  onOpenSearch: () => void;
  onToggleQuickSettings: () => void;
  onLaunchOrFocusApp: (appId: AppId) => void;
  onShowDesktop: () => void;
}

const APP_LABELS: Record<AppId, string> = {
  edge: 'Microsoft Edge',
  store: 'Microsoft Store',
  settings: 'Settings',
  explorer: 'File Explorer',
  calculator: 'Calculator',
  notepad: 'Notepad',
  terminal: 'Terminal',
  camera: 'Camera',
  obs: 'OBS Studio',
  streamloader: '[ST] Stream Loader',
  classblox: 'Classblox',
  yt: 'YT',
  paint: 'Paint',
  snake: 'Snake Arcade',
  tictactoe: 'Tic-Tac-Toe AI',
  piano: 'Synth Studio',
  music: 'Groove Music',
  todo: 'Microsoft To Do',
  calendar: 'Calendar',
  clock: 'Clock',
  minesweeper: 'Minesweeper',
  weather: 'Weather',
  minecraft: 'Minecraft',
  mystery: '???',
};

export const Taskbar: React.FC<TaskbarProps> = ({
  windows,
  activeWindowId,
  installedApps,
  startMenuOpen,
  widgetsOpen,
  quickSettingsOpen,
  onToggleStartMenu,
  onToggleWidgets,
  onOpenSearch,
  onToggleQuickSettings,
  onLaunchOrFocusApp,
  onShowDesktop,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const pinnedOrder: AppId[] = ['settings', 'explorer', 'edge', 'store'];
  const dynamicApps: AppId[] = [...installedApps];
  const openExtraApps = windows
    .map((w) => w.appId)
    .filter((id) => !pinnedOrder.includes(id) && !dynamicApps.includes(id));
  const taskbarApps: AppId[] = Array.from(new Set([...pinnedOrder, ...dynamicApps, ...openExtraApps]));

  const timeString = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const dateString = now.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: '2-digit' });

  return (
    <footer
      aria-label="Windows 11 Taskbar"
      className="fixed bottom-0 left-0 right-0 h-12 z-[900] win11-taskbar border-t border-black/[0.06] dark:border-white/[0.08] px-2.5 flex items-center justify-between select-none"
    >
      {/* Left: Win11React-matched Widgets button */}
      <div className="flex items-center shrink-0 sm:min-w-[96px]">
        <button
          type="button"
          aria-label="Widgets"
          aria-expanded={widgetsOpen}
          onClick={onToggleWidgets}
          className={`win11-task-btn w-8 h-8 sm:w-9 sm:h-9 rounded-[5px] flex items-center justify-center transition-colors ${
            widgetsOpen
              ? 'bg-white/80 dark:bg-white/15 shadow-2xs'
              : 'hover:bg-white/65 dark:hover:bg-white/10'
          }`}
        >
          <span className="win11-task-icon flex items-center justify-center">
            <WidgetTileIcon className="w-5 h-5 sm:w-[22px] sm:h-[22px]" />
          </span>
        </button>
      </div>

      {/* Centered Windows 11 App Dock */}
      <nav
        aria-label="Pinned and running applications"
        className="flex items-center gap-0.5 sm:gap-1 mx-auto min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          aria-label="Start"
          aria-expanded={startMenuOpen}
          onClick={onToggleStartMenu}
          className={`win11-task-btn relative w-8 h-8 sm:w-[38px] sm:h-[38px] shrink-0 rounded-[5px] flex items-center justify-center transition-colors ${
            startMenuOpen
              ? 'bg-white/80 dark:bg-white/15 shadow-2xs'
              : 'hover:bg-white/65 dark:hover:bg-white/10'
          }`}
        >
          <span className="win11-task-icon flex items-center justify-center">
            <WindowsLogoIcon className="w-5 h-5 sm:w-[22px] sm:h-[22px]" />
          </span>
        </button>

        <button
          type="button"
          aria-label="Search"
          onClick={onOpenSearch}
          className="win11-task-btn relative hidden xs:flex sm:flex w-8 h-8 sm:w-[38px] sm:h-[38px] shrink-0 rounded-[5px] items-center justify-center hover:bg-white/65 dark:hover:bg-white/10 transition-colors"
        >
          <span className="win11-task-icon flex items-center justify-center">
            <SearchFluentIcon className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
          </span>
        </button>

        {taskbarApps.map((appId) => {
          const matchingWindows = windows.filter((w) => w.appId === appId);
          const isOpen = matchingWindows.length > 0;
          const isFocused = matchingWindows.some((w) => w.id === activeWindowId && !w.minimized);
          return (
            <button
              key={appId}
              type="button"
              aria-label={APP_LABELS[appId]}
              onClick={() => onLaunchOrFocusApp(appId)}
              className={`win11-task-btn relative w-8 h-8 sm:w-[38px] sm:h-[38px] shrink-0 rounded-[5px] flex items-center justify-center transition-colors ${
                isFocused
                  ? 'bg-white/80 dark:bg-white/15 shadow-2xs'
                  : 'hover:bg-white/65 dark:hover:bg-white/10'
              }`}
            >
              <span className={`win11-task-icon flex items-center justify-center ${isOpen ? 'win11-popintro' : ''}`}>
                {getAppIcon(appId, 'w-5 h-5 sm:w-[22px] sm:h-[22px]')}
              </span>
              {isOpen && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{
                    scaleX: 1,
                    opacity: 1,
                    width: isFocused ? 14 : 6,
                  }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className={`absolute bottom-[2px] sm:bottom-[3px] h-[3px] rounded-full ${
                    isFocused
                      ? 'bg-[#0067C0] dark:bg-[#60CDFF]'
                      : 'bg-slate-500 dark:bg-slate-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right System Tray matching Win11React */}
      <div className="flex items-center gap-0.5 shrink-0 sm:min-w-[96px] justify-end">
        <button
          type="button"
          aria-label="Show hidden icons"
          onClick={onToggleQuickSettings}
          className="hidden sm:flex w-6 h-8 rounded-[4px] items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-white/65 dark:hover:bg-white/10 transition-colors"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          aria-label="Quick settings and 0250-WIFI"
          aria-expanded={quickSettingsOpen}
          onClick={onToggleQuickSettings}
          className={`h-8 sm:h-9 px-1.5 sm:px-2 rounded-[5px] flex items-center gap-1.5 sm:gap-2 text-slate-800 dark:text-slate-200 active:scale-95 transition-all ${
            quickSettingsOpen
              ? 'bg-white/80 dark:bg-white/15'
              : 'hover:bg-white/65 dark:hover:bg-white/10'
          }`}
        >
          <Wifi className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px]" />
          <Volume2 className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] hidden sm:block" />
          <BatteryFull className="w-3.5 h-3.5 sm:w-[15px] sm:h-[15px] hidden md:block" />
        </button>

        <button
          type="button"
          aria-label="System clock and calendar"
          onClick={onToggleQuickSettings}
          className="px-1.5 sm:px-2 py-1 rounded-[5px] hover:bg-white/65 dark:hover:bg-white/10 text-right leading-[1.2] text-[10px] sm:text-[11px] text-slate-800 dark:text-slate-200 tabular-nums transition-colors"
        >
          <div className="font-normal">{timeString}</div>
          <div className="text-[9.5px] sm:text-[10.5px] text-slate-700 dark:text-slate-300">{dateString}</div>
        </button>

        <button
          type="button"
          aria-label="Show desktop"
          onClick={onShowDesktop}
          className="hidden sm:block w-1.5 h-8 ml-0.5 border-l border-black/10 dark:border-white/10 hover:bg-white/60 dark:hover:bg-white/10 rounded-r transition-colors"
        />
      </div>
    </footer>
  );
};
