import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Palette, RefreshCw, Settings as SettingsIcon, Terminal } from 'lucide-react';
import { resolveFontPreset, resolveWallpaperUrl } from './data/storeApps';
import { auth } from './firebase/client';
import {
  addBookmarkToFirestore,
  fetchUserAccountsFromFirestore,
  fetchUserBookmarksFromFirestore,
  fetchUserStateFromFirestore,
  loadLocalState,
  removeBookmarkFromFirestore,
  saveLocalState,
  signInWithGoogleAccount,
  signOutGoogleAccount,
  syncAccountSlotsToFirestore,
  syncUserStateToFirestore,
} from './firebase/userStateService';
import type {
  AppId,
  DesktopState,
  EdgeBookmark,
  StoreAppId,
  ThemeMode,
  UserProfile,
  UvProxyConfig,
  WallpaperId,
  WinFontId,
  WindowInstance,
} from './types/os';
import {
  createAccountSlot,
  removeAccountSlot,
  switchToAccountSlot,
  syncActiveAccountIntoList,
} from './utils/accountHelpers';
import { playWindowsStartupSound } from './utils/winSound';
import { LockScreen } from './components/LockScreen';
import { MysteryLinkOverlay } from './components/MysteryLinkOverlay';
import { QuickSettingsFlyout } from './components/QuickSettingsFlyout';
import { StartMenu } from './components/StartMenu';
import { Taskbar } from './components/Taskbar';
import { WidgetsFlyout } from './components/WidgetsFlyout';
import { useMysteryLink } from './hooks/useMysteryLink';
import {
  CalculatorLogoIcon,
  CalendarLogoIcon,
  CameraLogoIcon,
  ClassbloxLogoIcon,
  ClockLogoIcon,
  EdgeLogoIcon,
  ExplorerLogoIcon,
  MinecraftLogoIcon,
  MinesweeperLogoIcon,
  MusicLogoIcon,
  MysteryLogoIcon,
  NotepadLogoIcon,
  ObsLogoIcon,
  PaintLogoIcon,
  PianoLogoIcon,
  RecycleBinIcon,
  SettingsLogoIcon,
  SnakeLogoIcon,
  StoreLogoIcon,
  StreamLoaderLogoIcon,
  TerminalLogoIcon,
  TicTacToeLogoIcon,
  TodoLogoIcon,
  UserFolderIcon,
  WeatherLogoIcon,
  YtLogoIcon,
} from './components/WinIcons';
import { WindowFrame } from './components/WindowFrame';
import { CalculatorApp } from './components/apps/CalculatorApp';
import { CalendarApp } from './components/apps/CalendarApp';
import { CameraApp } from './components/apps/CameraApp';
import { ClockApp } from './components/apps/ClockApp';
import { EdgeApp } from './components/apps/EdgeApp';
import { FileExplorerApp } from './components/apps/FileExplorerApp';
import { MinesweeperApp } from './components/apps/MinesweeperApp';
import { MusicApp } from './components/apps/MusicApp';
import { MysteryApp } from './components/apps/MysteryApp';
import { NotepadApp } from './components/apps/NotepadApp';
import { ObsStudioApp } from './components/apps/ObsStudioApp';
import { PaintApp } from './components/apps/PaintApp';
import { PianoApp } from './components/apps/PianoApp';
import { SettingsApp } from './components/apps/SettingsApp';
import { SnakeApp } from './components/apps/SnakeApp';
import { StoreApp } from './components/apps/StoreApp';
import { StreamLoaderApp } from './components/apps/StreamLoaderApp';
import { TerminalApp } from './components/apps/TerminalApp';
import { TicTacToeApp } from './components/apps/TicTacToeApp';
import { TodoApp } from './components/apps/TodoApp';
import { WeatherApp } from './components/apps/WeatherApp';
import { WebAppWindow } from './components/apps/WebAppWindow';

const WINDOW_DEFAULTS: Record<AppId, { title: string; width: number; height: number }> = {
  settings: { title: 'Settings', width: 920, height: 620 },
  store: { title: 'Microsoft Store', width: 960, height: 640 },
  edge: { title: 'Microsoft Edge', width: 1020, height: 660 },
  explorer: { title: 'File Explorer', width: 780, height: 520 },
  calculator: { title: 'Calculator', width: 340, height: 520 },
  notepad: { title: 'Notepad', width: 680, height: 480 },
  terminal: { title: 'Terminal', width: 760, height: 480 },
  camera: { title: 'Camera', width: 680, height: 500 },
  obs: { title: 'OBS Studio', width: 1040, height: 700 },
  streamloader: { title: '[ST] Stream Loader', width: 1020, height: 670 },
  classblox: { title: 'Classblox', width: 1000, height: 650 },
  minecraft: { title: 'Minecraft', width: 1000, height: 650 },
  yt: { title: 'YT', width: 1000, height: 650 },
  paint: { title: 'Paint', width: 920, height: 610 },
  snake: { title: 'Snake Arcade', width: 660, height: 540 },
  tictactoe: { title: 'Tic-Tac-Toe AI', width: 520, height: 560 },
  piano: { title: 'Synth Studio', width: 740, height: 440 },
  music: { title: 'Groove Music', width: 720, height: 480 },
  todo: { title: 'Microsoft To Do', width: 680, height: 520 },
  calendar: { title: 'Calendar', width: 820, height: 560 },
  clock: { title: 'Clock', width: 740, height: 520 },
  minesweeper: { title: 'Minesweeper', width: 640, height: 590 },
  weather: { title: 'Weather', width: 820, height: 560 },
  mystery: { title: '???', width: 540, height: 460 },
};

export default function App() {
  const [state, setState] = useState<DesktopState>(() => loadLocalState());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [remoteDocExists, setRemoteDocExists] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const zCounterRef = useRef(20);

  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [widgetsOpen, setWidgetsOpen] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [locked, setLocked] = useState(() => {
    if (typeof window === 'undefined') return true;
    return new URLSearchParams(window.location.search).get('autostart') !== '1';
  });
  const [lockInitialStage, setLockInitialStage] = useState<'locked' | 'signin'>('locked');
  const [switchingBanner, setSwitchingBanner] = useState<{ name: string; avatarUrl: string } | null>(
    null,
  );
  const [brightness, setBrightness] = useState(100);
  const [volume, setVolume] = useState(75);
  const [recentApps, setRecentApps] = useState<AppId[]>(['edge', 'notepad', 'calculator']);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

  const syncTimerRef = useRef<number | null>(null);
  const switchTimerRef = useRef<number | null>(null);
  const isHydratingRef = useRef(false);

  const closeMysteryWindow = useCallback(() => {
    setWindows((prev) => prev.filter((w) => w.appId !== 'mystery'));
  }, []);

  const mysteryLink = useMysteryLink({
    onAutoCloseMysteryWindow: closeMysteryWindow,
  });

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  // Sync custom system font globally via CSS variables
  useEffect(() => {
    const preset = resolveFontPreset(state.fontFamily);
    document.documentElement.style.setProperty('--win-font-family', preset.cssFamily);
    document.documentElement.style.setProperty('--win-display-font', preset.displayFamily);
  }, [state.fontFamily]);

  // Persist local state whenever desktop state changes
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    };
  }, []);

  // Listen for Firebase Auth state & hydrate remote user document + accounts subcollection
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setRemoteDocExists(false);
        return;
      }

      isHydratingRef.current = true;
      void (async () => {
        try {
          const { state: remoteState, exists } = await fetchUserStateFromFirestore(user.uid);
          setRemoteDocExists(exists);

          if (exists) {
            const [remoteBookmarks, remoteAccounts] = await Promise.all([
              fetchUserBookmarksFromFirestore(user.uid),
              fetchUserAccountsFromFirestore(user.uid),
            ]);
            setState((prev) =>
              syncActiveAccountIntoList({
                ...prev,
                ...remoteState,
                activeAccountId: remoteState.activeAccountId || prev.activeAccountId,
                accounts: remoteAccounts.length > 0 ? remoteAccounts : prev.accounts,
                profile: remoteState.profile || prev.profile,
                proxyConfig: remoteState.proxyConfig || prev.proxyConfig,
                installedApps: remoteState.installedApps || prev.installedApps,
                bookmarks: remoteBookmarks.length > 0 ? remoteBookmarks : prev.bookmarks,
              }),
            );
          } else {
            const current = loadLocalState();
            await syncUserStateToFirestore(user.uid, current, false);
            await syncAccountSlotsToFirestore(user.uid, current.accounts);
            setRemoteDocExists(true);
            for (const bm of current.bookmarks.slice(0, 10)) {
              await addBookmarkToFirestore(user.uid, bm);
            }
          }
        } catch (err) {
          console.error('Firebase hydration failed:', err);
          setSyncStatus('error');
        } finally {
          isHydratingRef.current = false;
        }
      })();
    });

    return () => unsub();
  }, []);

  const scheduleCloudSync = useCallback(
    (nextState: DesktopState) => {
      if (!firebaseUser || isHydratingRef.current) return;
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      setSyncStatus('saving');
      syncTimerRef.current = window.setTimeout(() => {
        void (async () => {
          try {
            await syncUserStateToFirestore(firebaseUser.uid, nextState, remoteDocExists);
            await syncAccountSlotsToFirestore(firebaseUser.uid, nextState.accounts);
            setRemoteDocExists(true);
            setSyncStatus('saved');
          } catch (err) {
            console.error('Firebase sync error:', err);
            setSyncStatus('error');
          }
        })();
      }, 1000);
    },
    [firebaseUser, remoteDocExists],
  );

  const updateDesktopState = useCallback(
    (updater: (prev: DesktopState) => DesktopState) => {
      setState((prev) => {
        const next = syncActiveAccountIntoList(updater(prev));
        scheduleCloudSync(next);
        return next;
      });
    },
    [scheduleCloudSync],
  );

  const launchApp = useCallback(
    (appId: AppId, initialSection?: string, initialUrl?: string) => {
      setStartMenuOpen(false);
      setWidgetsOpen(false);
      setQuickSettingsOpen(false);
      setContextMenu(null);
      setRecentApps((prev) => [appId, ...prev.filter((id) => id !== appId)].slice(0, 8));

      setWindows((prev) => {
        const existing = prev.find((w) => w.appId === appId);
        const nextZ = ++zCounterRef.current;

        if (existing) {
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id
              ? {
                  ...w,
                  minimized: false,
                  zIndex: nextZ,
                  initialSection: initialSection || w.initialSection,
                  initialUrl: initialUrl || w.initialUrl,
                }
              : w,
          );
        }

        const spec = WINDOW_DEFAULTS[appId];
        const offset = (prev.length % 5) * 28;
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
        const width = Math.min(spec.width, vw - 32);
        const height = Math.min(spec.height, vh - 80);
        const x = Math.max(16, Math.round((vw - width) / 2) + offset - 40);
        const y = Math.max(16, Math.round((vh - 48 - height) / 2) + offset - 20);

        const newWin: WindowInstance = {
          id: `${appId}-${Date.now()}`,
          appId,
          title: spec.title,
          x,
          y,
          width,
          height,
          zIndex: nextZ,
          minimized: false,
          maximized: vw < 680,
          initialSection,
          initialUrl,
        };
        setActiveWindowId(newWin.id);
        return [...prev, newWin];
      });
    },
    [],
  );

  const focusWindow = (id: string) => {
    const nextZ = ++zCounterRef.current;
    setActiveWindowId(id);
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ, minimized: false } : w)),
    );
  };

  const handleTaskbarAppClick = (appId: AppId) => {
    setStartMenuOpen(false);
    setWidgetsOpen(false);
    setQuickSettingsOpen(false);
    const existing = windows.find((w) => w.appId === appId);
    if (!existing) {
      launchApp(appId);
      return;
    }
    if (existing.id === activeWindowId && !existing.minimized) {
      setWindows((prev) =>
        prev.map((w) => (w.id === existing.id ? { ...w, minimized: true } : w)),
      );
      setActiveWindowId(null);
    } else {
      focusWindow(existing.id);
    }
  };

  const handleShowDesktop = () => {
    setStartMenuOpen(false);
    setWidgetsOpen(false);
    setQuickSettingsOpen(false);
    const anyVisible = windows.some((w) => !w.minimized);
    if (anyVisible) {
      setWindows((prev) => prev.map((w) => ({ ...w, minimized: true })));
      setActiveWindowId(null);
    } else {
      setWindows((prev) => prev.map((w) => ({ ...w, minimized: false })));
    }
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    updateDesktopState((prev) => ({ ...prev, profile }));
  };

  const handleUpdatePin = (pinEnabled: boolean, pinCode: string) => {
    const cleanPin = pinEnabled && /^[0-9]{4,12}$/.test(pinCode) ? pinCode : '';
    updateDesktopState((prev) => ({
      ...prev,
      pinEnabled: Boolean(pinEnabled && cleanPin.length >= 4),
      pinCode: cleanPin,
    }));
  };

  const handleUpdateTheme = (
    theme: ThemeMode,
    wallpaper?: WallpaperId,
    customWallpaperUrl?: string,
  ) => {
    updateDesktopState((prev) => ({
      ...prev,
      theme,
      wallpaper: wallpaper || (theme === 'dark' ? 'bloom-dark' : 'bloom-light'),
      customWallpaperUrl:
        customWallpaperUrl !== undefined ? customWallpaperUrl : prev.customWallpaperUrl,
    }));
  };

  const handleUpdateFont = (fontFamily: WinFontId) => {
    updateDesktopState((prev) => ({ ...prev, fontFamily }));
  };

  const handleCreateAccount = (input: {
    firstName: string;
    lastName?: string;
    pinCode?: string;
    avatarUrl?: string;
  }) => {
    const slot = createAccountSlot({
      firstName: input.firstName,
      lastName: input.lastName,
      pinCode: input.pinCode,
      avatarUrl: input.avatarUrl,
    });
    updateDesktopState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, slot],
    }));
    return slot.id;
  };

  const handleSelectAccountOnLockScreen = (accountId: string) => {
    setState((prev) => {
      const next = switchToAccountSlot(prev, accountId);
      scheduleCloudSync(next);
      return next;
    });
  };

  const handleSwitchAccountFromDesktop = (accountId: string) => {
    if (accountId === state.activeAccountId) return;
    const targetAccount = state.accounts.find((a) => a.id === accountId);
    if (!targetAccount) return;

    setStartMenuOpen(false);
    setWidgetsOpen(false);
    setQuickSettingsOpen(false);
    setWindows([]);
    setActiveWindowId(null);

    setState((prev) => {
      const next = switchToAccountSlot(prev, accountId);
      scheduleCloudSync(next);
      return next;
    });

    if (targetAccount.pinEnabled && /^[0-9]{4,12}$/.test(targetAccount.pinCode)) {
      setLockInitialStage('signin');
      setLocked(true);
    } else {
      const fullName =
        `${targetAccount.profile.firstName} ${targetAccount.profile.lastName}`.trim() || 'Guest';
      setSwitchingBanner({ name: fullName, avatarUrl: targetAccount.profile.avatarUrl });
      playWindowsStartupSound(volume);
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = window.setTimeout(() => {
        setSwitchingBanner(null);
      }, 650);
    }
  };

  const handleRemoveAccount = (accountId: string) => {
    updateDesktopState((prev) => removeAccountSlot(prev, accountId));
  };

  const handleInstallApp = (appId: StoreAppId) => {
    setRecentApps((prev) => [appId, ...prev.filter((id) => id !== appId)].slice(0, 8));
    updateDesktopState((prev) => {
      if (prev.installedApps.includes(appId)) return prev;
      return { ...prev, installedApps: [...prev.installedApps, appId] };
    });
  };

  const handleUninstallApp = (appId: StoreAppId) => {
    setWindows((prev) => prev.filter((w) => w.appId !== appId));
    setRecentApps((prev) => prev.filter((id) => id !== appId));
    updateDesktopState((prev) => ({
      ...prev,
      installedApps: prev.installedApps.filter((id) => id !== appId),
    }));
  };

  const handleSaveProxyConfig = (proxyConfig: UvProxyConfig) => {
    updateDesktopState((prev) => ({ ...prev, proxyConfig }));
    void fetch('/api/uv/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(proxyConfig),
    }).catch(() => {});
  };

  const handleAddBookmark = (title: string, url: string) => {
    const newBm: EdgeBookmark = { id: `bm_${Date.now()}`, title, url };
    updateDesktopState((prev) => ({
      ...prev,
      bookmarks: [...prev.bookmarks, newBm],
    }));
    if (firebaseUser) {
      void addBookmarkToFirestore(firebaseUser.uid, newBm);
    }
  };

  const handleRemoveBookmark = (id: string) => {
    updateDesktopState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
    if (firebaseUser) {
      void removeBookmarkFromFirestore(firebaseUser.uid, id);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogleAccount();
    } catch (err) {
      console.error('Google sign-in dismissed or failed:', err);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleAccount();
  };

  const userFirst = state.profile.firstName.trim() || 'Guest';
  const activeWallpaperUrl = resolveWallpaperUrl(state.wallpaper, state.customWallpaperUrl);

  const desktopIcons: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    onOpen: () => void;
  }> = [
    {
      id: 'user-folder',
      label: userFirst,
      icon: <UserFolderIcon className="w-10 h-10" />,
      onOpen: () => launchApp('explorer', 'user'),
    },
    {
      id: 'recycle-bin',
      label: 'Recycle Bin',
      icon: <RecycleBinIcon className="w-10 h-10" />,
      onOpen: () => launchApp('explorer', 'thispc'),
    },
    {
      id: 'explorer',
      label: 'File Explorer',
      icon: <ExplorerLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('explorer', 'thispc'),
    },
    {
      id: 'store',
      label: 'Microsoft Store',
      icon: <StoreLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('store'),
    },
    {
      id: 'edge',
      label: 'Microsoft Edge',
      icon: <EdgeLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('edge'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <SettingsLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('settings'),
    },
    {
      id: 'calculator',
      label: 'Calculator',
      icon: <CalculatorLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('calculator'),
    },
    {
      id: 'notepad',
      label: 'Notepad',
      icon: <NotepadLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('notepad'),
    },
    {
      id: 'terminal',
      label: 'Terminal',
      icon: <TerminalLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('terminal'),
    },
    {
      id: 'camera',
      label: 'Camera',
      icon: <CameraLogoIcon className="w-10 h-10" />,
      onOpen: () => launchApp('camera'),
    },
    ...(state.installedApps.includes('obs')
      ? [
          {
            id: 'obs',
            label: 'OBS Studio',
            icon: <ObsLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('obs'),
          },
        ]
      : []),
    ...(state.installedApps.includes('streamloader')
      ? [
          {
            id: 'streamloader',
            label: '[ST] Stream Loader',
            icon: <StreamLoaderLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('streamloader'),
          },
        ]
      : []),
    ...(state.installedApps.includes('classblox')
      ? [
          {
            id: 'classblox',
            label: 'Classblox',
            icon: <ClassbloxLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('classblox'),
          },
        ]
      : []),
    ...(state.installedApps.includes('minecraft')
      ? [
          {
            id: 'minecraft',
            label: 'Minecraft',
            icon: <MinecraftLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('minecraft'),
          },
        ]
      : []),
    ...(state.installedApps.includes('yt')
      ? [
          {
            id: 'yt',
            label: 'YT',
            icon: <YtLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('yt'),
          },
        ]
      : []),
    ...(state.installedApps.includes('paint')
      ? [
          {
            id: 'paint',
            label: 'Paint',
            icon: <PaintLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('paint'),
          },
        ]
      : []),
    ...(state.installedApps.includes('minesweeper')
      ? [
          {
            id: 'minesweeper',
            label: 'Minesweeper',
            icon: <MinesweeperLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('minesweeper'),
          },
        ]
      : []),
    ...(state.installedApps.includes('snake')
      ? [
          {
            id: 'snake',
            label: 'Snake Arcade',
            icon: <SnakeLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('snake'),
          },
        ]
      : []),
    ...(state.installedApps.includes('tictactoe')
      ? [
          {
            id: 'tictactoe',
            label: 'Tic-Tac-Toe AI',
            icon: <TicTacToeLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('tictactoe'),
          },
        ]
      : []),
    ...(state.installedApps.includes('piano')
      ? [
          {
            id: 'piano',
            label: 'Synth Studio',
            icon: <PianoLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('piano'),
          },
        ]
      : []),
    ...(state.installedApps.includes('music')
      ? [
          {
            id: 'music',
            label: 'Groove Music',
            icon: <MusicLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('music'),
          },
        ]
      : []),
    ...(state.installedApps.includes('todo')
      ? [
          {
            id: 'todo',
            label: 'Microsoft To Do',
            icon: <TodoLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('todo'),
          },
        ]
      : []),
    ...(state.installedApps.includes('calendar')
      ? [
          {
            id: 'calendar',
            label: 'Calendar',
            icon: <CalendarLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('calendar'),
          },
        ]
      : []),
    ...(state.installedApps.includes('clock')
      ? [
          {
            id: 'clock',
            label: 'Clock',
            icon: <ClockLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('clock'),
          },
        ]
      : []),
    ...(state.installedApps.includes('weather')
      ? [
          {
            id: 'weather',
            label: 'Weather',
            icon: <WeatherLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('weather'),
          },
        ]
      : []),
    ...(state.installedApps.includes('mystery')
      ? [
          {
            id: 'mystery',
            label: '???',
            icon: <MysteryLogoIcon className="w-10 h-10" />,
            onOpen: () => launchApp('mystery'),
          },
        ]
      : []),
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="win11-desktop-root"
        className="relative w-screen h-screen overflow-hidden select-none bg-[#B9D9FA] dark:bg-[#0B172A] transition-[background-image] duration-500"
        style={{
          backgroundImage: `url(${activeWallpaperUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        onClick={() => {
          if (startMenuOpen) setStartMenuOpen(false);
          if (widgetsOpen) setWidgetsOpen(false);
          if (quickSettingsOpen) setQuickSettingsOpen(false);
          if (contextMenu) setContextMenu(null);
        }}
        onContextMenu={(e) => {
          if ((e.target as HTMLElement).closest('[role="dialog"]')) return;
          e.preventDefault();
          setStartMenuOpen(false);
          setWidgetsOpen(false);
          setQuickSettingsOpen(false);
          setContextMenu({
            x: Math.min(e.clientX, window.innerWidth - 220),
            y: Math.min(e.clientY, window.innerHeight - 200),
          });
        }}
      >
        {/* Brightness overlay */}
        {brightness < 100 && (
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-[990] bg-black"
            style={{ opacity: (100 - brightness) / 140 }}
          />
        )}

        {/* Win11React-matched Desktop Icons Column Grid */}
        <main
          aria-label="Windows 11 Desktop"
          className="p-2.5 pb-16 h-[calc(100vh-48px)] grid grid-flow-col grid-rows-[repeat(auto-fill,88px)] auto-cols-[80px] gap-x-1 gap-y-1.5 w-fit"
        >
          {desktopIcons.map((item, idx) => (
            <motion.button
              key={item.id}
              type="button"
              initial={{ opacity: 0, y: 10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                delay: Math.min(idx * 0.025, 0.25),
                type: 'spring',
                stiffness: 420,
                damping: 28,
              }}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                item.onOpen();
              }}
              className="flex flex-col items-center justify-start gap-1 py-1.5 px-1 rounded-[4px] hover:bg-white/20 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:bg-white/25 focus-visible:ring-1 focus-visible:ring-white/60 transition-colors text-center"
            >
              {item.icon}
              <span className="text-[11.5px] font-normal leading-[1.2] line-clamp-2 win11-desktop-label">
                {item.label}
              </span>
            </motion.button>
          ))}
        </main>

        {/* Open Windows */}
        <AnimatePresence>
          {windows.map((win) => (
            <WindowFrame
              key={win.id}
              win={win}
              isActive={win.id === activeWindowId}
              onFocus={() => focusWindow(win.id)}
              onMinimize={() => {
                setWindows((prev) =>
                  prev.map((w) => (w.id === win.id ? { ...w, minimized: true } : w)),
                );
                setActiveWindowId(null);
              }}
              onToggleMaximize={() => {
                setWindows((prev) =>
                  prev.map((w) => (w.id === win.id ? { ...w, maximized: !w.maximized } : w)),
                );
              }}
              onSnap={(zone) => {
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                setWindows((prev) =>
                  prev.map((w) => {
                    if (w.id !== win.id) return w;
                    if (zone === 'maximize') {
                      return { ...w, maximized: true };
                    }
                    if (zone === 'left') {
                      return {
                        ...w,
                        maximized: false,
                        x: 0,
                        y: 0,
                        width: Math.floor(vw / 2),
                        height: vh - 48,
                      };
                    }
                    return {
                      ...w,
                      maximized: false,
                      x: Math.floor(vw / 2),
                      y: 0,
                      width: Math.ceil(vw / 2),
                      height: vh - 48,
                    };
                  }),
                );
              }}
              onClose={() => {
                setWindows((prev) => prev.filter((w) => w.id !== win.id));
                if (activeWindowId === win.id) setActiveWindowId(null);
              }}
              onMove={(x, y) => {
                setWindows((prev) => prev.map((w) => (w.id === win.id ? { ...w, x, y } : w)));
              }}
            >
              {win.appId === 'settings' && (
                <SettingsApp
                  key={`${win.id}-${win.initialSection || 'default'}`}
                  state={state}
                  initialSection={win.initialSection}
                  firebaseUser={firebaseUser}
                  syncStatus={syncStatus}
                  onUpdateProfile={handleUpdateProfile}
                  onUpdatePin={handleUpdatePin}
                  onUpdateTheme={handleUpdateTheme}
                  onUpdateFont={handleUpdateFont}
                  onSwitchAccount={handleSwitchAccountFromDesktop}
                  onCreateAccount={handleCreateAccount}
                  onRemoveAccount={handleRemoveAccount}
                  onUninstallApp={handleUninstallApp}
                  onLaunchApp={(id) => launchApp(id)}
                  onGoogleSignIn={handleGoogleSignIn}
                  onGoogleSignOut={handleGoogleSignOut}
                />
              )}

              {win.appId === 'store' && (
                <StoreApp
                  installedApps={state.installedApps}
                  onInstallApp={handleInstallApp}
                  onLaunchApp={(id) => launchApp(id)}
                />
              )}

              {win.appId === 'edge' && (
                <EdgeApp
                  proxyConfig={state.proxyConfig}
                  bookmarks={state.bookmarks}
                  initialUrl={win.initialUrl}
                  onSaveProxyConfig={handleSaveProxyConfig}
                  onAddBookmark={handleAddBookmark}
                  onRemoveBookmark={handleRemoveBookmark}
                />
              )}

              {win.appId === 'explorer' && (
                <FileExplorerApp
                  key={`${win.id}-${win.initialSection || 'thispc'}`}
                  installedApps={state.installedApps}
                  proxyConfig={state.proxyConfig}
                  profile={state.profile}
                  initialSection={win.initialSection}
                  onLaunchApp={(id) => launchApp(id)}
                />
              )}

              {win.appId === 'calculator' && <CalculatorApp />}

              {win.appId === 'notepad' && <NotepadApp />}

              {win.appId === 'terminal' && (
                <TerminalApp
                  profile={state.profile}
                  proxyConfig={state.proxyConfig}
                  installedApps={state.installedApps}
                  onLaunchApp={(id) => launchApp(id)}
                />
              )}

              {win.appId === 'camera' && (
                <CameraApp
                  profile={state.profile}
                  onUpdateProfile={handleUpdateProfile}
                />
              )}

              {win.appId === 'obs' && (
                <ObsStudioApp
                  profile={state.profile}
                  onLaunchApp={(id) => {
                    if (id === 'streamloader') handleInstallApp('streamloader');
                    launchApp(id);
                  }}
                />
              )}

              {win.appId === 'streamloader' && (
                <StreamLoaderApp
                  profile={state.profile}
                  onLaunchObs={(targetId = 'obs') => {
                    if (targetId === 'obs') handleInstallApp('obs');
                    launchApp(targetId);
                  }}
                />
              )}

              {win.appId === 'paint' && <PaintApp />}
              {win.appId === 'snake' && <SnakeApp />}
              {win.appId === 'tictactoe' && <TicTacToeApp />}
              {win.appId === 'piano' && <PianoApp />}
              {win.appId === 'music' && <MusicApp />}
              {win.appId === 'todo' && <TodoApp />}
              {win.appId === 'calendar' && <CalendarApp />}
              {win.appId === 'clock' && <ClockApp />}
              {win.appId === 'minesweeper' && <MinesweeperApp />}
              {win.appId === 'weather' && <WeatherApp />}

              {win.appId === 'mystery' && (
                <MysteryApp
                  status={mysteryLink.status}
                  createdCode={mysteryLink.createdCode}
                  pairedCode={mysteryLink.pairedCode}
                  role={mysteryLink.role}
                  error={mysteryLink.error}
                  isLaptop={mysteryLink.isLaptop}
                  onCreateCode={mysteryLink.createCode}
                  onUseCode={mysteryLink.useCode}
                  onDisconnect={mysteryLink.disconnectLink}
                />
              )}

              {(win.appId === 'classblox' || win.appId === 'yt' || win.appId === 'minecraft') && (
                <WebAppWindow appId={win.appId} proxyConfig={state.proxyConfig} />
              )}
            </WindowFrame>
          ))}
        </AnimatePresence>

        {/* Desktop Right-Click Context Menu */}
        <AnimatePresence>
          {contextMenu && (
            <motion.div
              role="menu"
              aria-label="Desktop context menu"
              initial={{ opacity: 0, scale: 0.94, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -4 }}
              transition={{ duration: 0.12, ease: 'easeOut' }}
              style={{ left: contextMenu.x, top: contextMenu.y }}
              onClick={(e) => e.stopPropagation()}
              className="fixed w-52 rounded-[8px] win11-mica-window shadow-xl p-1.5 z-[960] text-xs text-slate-800 dark:text-slate-100"
            >
              <button
                type="button"
                onClick={() => launchApp('terminal')}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-left"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Open in Terminal</span>
              </button>
              <button
                type="button"
                onClick={() => launchApp('settings', 'personalization')}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-left"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Personalize</span>
              </button>
              <button
                type="button"
                onClick={() => launchApp('settings', 'system')}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-left"
              >
                <SettingsIcon className="w-3.5 h-3.5" />
                <span>Display settings</span>
              </button>
              <button
                type="button"
                onClick={() => setContextMenu(null)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-left"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Taskbar & Shell Flyouts */}
        <div onClick={(e) => e.stopPropagation()}>
          <WidgetsFlyout
            open={widgetsOpen}
            profile={state.profile}
            installedApps={state.installedApps}
            onClose={() => setWidgetsOpen(false)}
            onLaunchApp={(appId, sec, url) => launchApp(appId, sec, url)}
          />

          <StartMenu
            open={startMenuOpen}
            profile={state.profile}
            accounts={state.accounts}
            activeAccountId={state.activeAccountId}
            installedApps={state.installedApps}
            recentApps={recentApps}
            firebaseUser={firebaseUser}
            onClose={() => setStartMenuOpen(false)}
            onLaunchApp={(appId, sec) => launchApp(appId, sec)}
            onLockScreen={() => {
              setLockInitialStage('locked');
              setLocked(true);
            }}
            onSwitchAccount={handleSwitchAccountFromDesktop}
            onCreateAccount={handleCreateAccount}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSignOut={handleGoogleSignOut}
          />

          <QuickSettingsFlyout
            open={quickSettingsOpen}
            theme={state.theme}
            brightness={brightness}
            volume={volume}
            onChangeBrightness={setBrightness}
            onChangeVolume={setVolume}
            onToggleTheme={() =>
              handleUpdateTheme(state.theme === 'dark' ? 'light' : 'dark')
            }
            onOpenSettings={(sec) => launchApp('settings', sec)}
          />

          <Taskbar
            windows={windows}
            activeWindowId={activeWindowId}
            installedApps={state.installedApps}
            startMenuOpen={startMenuOpen}
            widgetsOpen={widgetsOpen}
            quickSettingsOpen={quickSettingsOpen}
            onToggleStartMenu={() => {
              setWidgetsOpen(false);
              setQuickSettingsOpen(false);
              setStartMenuOpen((v) => !v);
            }}
            onToggleWidgets={() => {
              setStartMenuOpen(false);
              setQuickSettingsOpen(false);
              setWidgetsOpen((v) => !v);
            }}
            onOpenSearch={() => {
              setWidgetsOpen(false);
              setQuickSettingsOpen(false);
              setStartMenuOpen(true);
            }}
            onToggleQuickSettings={() => {
              setStartMenuOpen(false);
              setWidgetsOpen(false);
              setQuickSettingsOpen((v) => !v);
            }}
            onLaunchOrFocusApp={handleTaskbarAppClick}
            onShowDesktop={handleShowDesktop}
          />
        </div>

        {/* Smooth Account Switch Welcome Curtain (when target account has no PIN) */}
        <AnimatePresence>
          {switchingBanner && !locked && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-[995] bg-black/55 backdrop-blur-2xl flex flex-col items-center justify-center text-white"
            >
              <img
                src={switchingBanner.avatarUrl}
                alt={switchingBanner.name}
                className="w-28 h-28 rounded-full object-cover border-2 border-white/30 shadow-2xl mb-4"
              />
              <div className="text-xl font-semibold mb-3">{switchingBanner.name}</div>
              <div className="flex items-center gap-2.5 text-sm text-white/90">
                <svg className="w-5 h-5" viewBox="0 0 16 16" aria-hidden="true">
                  <circle
                    cx="8"
                    cy="8"
                    r="7"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    className="win11-spinner-circle"
                  />
                </svg>
                <span>Welcome</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <MysteryLinkOverlay
          linked={mysteryLink.status === 'linked'}
          remoteCursor={mysteryLink.remoteCursor}
          remoteCursorSentActive={mysteryLink.remoteCursorSentActive}
          pointerLocked={mysteryLink.pointerLocked}
          remoteKeyboardSentActive={mysteryLink.remoteKeyboardSentActive}
          incomingKeyboardActive={mysteryLink.incomingKeyboardActive}
          incomingTypingHudText={mysteryLink.incomingTypingHudText}
          commandBarOpen={mysteryLink.commandBarOpen}
          commandBarText={mysteryLink.commandBarText}
          bigPopup={mysteryLink.bigPopup}
          onChangeCommandBarText={mysteryLink.setCommandBarText}
          onSubmitCommandBar={mysteryLink.submitCommandBarMessage}
          onCloseCommandBar={() => mysteryLink.setCommandBarOpen(false)}
          onDismissPopup={() => mysteryLink.setBigPopup(null)}
          onRequestSteerLock={mysteryLink.requestSteerPointerLock}
        />

        <AnimatePresence>
          {locked && (
            <LockScreen
              profile={state.profile}
              accounts={state.accounts}
              activeAccountId={state.activeAccountId}
              wallpaper={state.wallpaper}
              customWallpaperUrl={state.customWallpaperUrl}
              pinEnabled={state.pinEnabled}
              pinCode={state.pinCode}
              initialStage={lockInitialStage}
              volume={volume}
              onUnlock={() => setLocked(false)}
              onUpdatePin={handleUpdatePin}
              onSelectAccount={handleSelectAccountOnLockScreen}
              onCreateAccount={handleCreateAccount}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
