import type { AppId, StoreAppId } from '../types/os';

export interface StartAppEntry {
  id: AppId;
  label: string;
  category: string;
  pinnedOrder: number;
  isStoreApp?: boolean;
}

export interface RecommendedEntry {
  key: string;
  title: string;
  subtitle: string;
  appId: AppId;
  section?: string;
  badge?: 'Recently added' | 'File' | 'App' | 'System';
}

const CORE_APPS: StartAppEntry[] = [
  { id: 'edge', label: 'Microsoft Edge', category: 'Browser', pinnedOrder: 1 },
  { id: 'store', label: 'Microsoft Store', category: 'Store', pinnedOrder: 2 },
  { id: 'settings', label: 'Settings', category: 'System', pinnedOrder: 3 },
  { id: 'explorer', label: 'File Explorer', category: 'Files', pinnedOrder: 4 },
  { id: 'notepad', label: 'Notepad', category: 'Notes & Docs', pinnedOrder: 5 },
  { id: 'calculator', label: 'Calculator', category: 'Utilities', pinnedOrder: 6 },
  { id: 'terminal', label: 'Terminal', category: 'Developer', pinnedOrder: 7 },
  { id: 'camera', label: 'Camera', category: 'Media', pinnedOrder: 8 },
];

const STORE_APP_ENTRIES: Record<StoreAppId, StartAppEntry> = {
  obs: {
    id: 'obs',
    label: 'OBS Studio',
    category: 'Streaming & Video',
    pinnedOrder: 9,
    isStoreApp: true,
  },
  streamloader: {
    id: 'streamloader',
    label: '[ST] Stream Loader',
    category: 'Streaming & Video',
    pinnedOrder: 10,
    isStoreApp: true,
  },
  classblox: {
    id: 'classblox',
    label: 'Classblox',
    category: 'Recently added app',
    pinnedOrder: 11,
    isStoreApp: true,
  },
  yt: {
    id: 'yt',
    label: 'YT',
    category: 'Recently added app',
    pinnedOrder: 12,
    isStoreApp: true,
  },
  paint: {
    id: 'paint',
    label: 'Paint',
    category: 'Creativity',
    pinnedOrder: 13,
    isStoreApp: true,
  },
  minesweeper: {
    id: 'minesweeper',
    label: 'Minesweeper',
    category: 'Games',
    pinnedOrder: 14,
    isStoreApp: true,
  },
  snake: {
    id: 'snake',
    label: 'Snake Arcade',
    category: 'Games',
    pinnedOrder: 15,
    isStoreApp: true,
  },
  tictactoe: {
    id: 'tictactoe',
    label: 'Tic-Tac-Toe AI',
    category: 'Games',
    pinnedOrder: 16,
    isStoreApp: true,
  },
  piano: {
    id: 'piano',
    label: 'Synth Studio',
    category: 'Entertainment',
    pinnedOrder: 17,
    isStoreApp: true,
  },
  music: {
    id: 'music',
    label: 'Groove Music',
    category: 'Entertainment',
    pinnedOrder: 18,
    isStoreApp: true,
  },
  todo: {
    id: 'todo',
    label: 'Microsoft To Do',
    category: 'Utilities',
    pinnedOrder: 19,
    isStoreApp: true,
  },
  calendar: {
    id: 'calendar',
    label: 'Calendar',
    category: 'Utilities',
    pinnedOrder: 20,
    isStoreApp: true,
  },
  clock: {
    id: 'clock',
    label: 'Clock',
    category: 'Utilities',
    pinnedOrder: 21,
    isStoreApp: true,
  },
  weather: {
    id: 'weather',
    label: 'Weather',
    category: 'News & Weather',
    pinnedOrder: 22,
    isStoreApp: true,
  },
  minecraft: {
    id: 'minecraft',
    label: 'Minecraft',
    category: 'Games & Creative',
    pinnedOrder: 23,
    isStoreApp: true,
  },
  mystery: {
    id: 'mystery',
    label: '???',
    category: 'Utilities',
    pinnedOrder: 24,
    isStoreApp: true,
  },
};

export function getStartApps(installedApps: StoreAppId[]): StartAppEntry[] {
  const extras: StartAppEntry[] = installedApps
    .filter((id): id is StoreAppId => Boolean(STORE_APP_ENTRIES[id]))
    .map((id) => STORE_APP_ENTRIES[id]);
  return [...CORE_APPS, ...extras].sort((a, b) => a.pinnedOrder - b.pinnedOrder);
}

export function buildAllAppsSections(installedApps: StoreAppId[]): {
  recentlyAdded: StartAppEntry[];
  alphabetical: Array<{ letter: string; items: StartAppEntry[] }>;
} {
  const all = getStartApps(installedApps);
  const recentlyAdded = installedApps
    .filter((id): id is StoreAppId => Boolean(STORE_APP_ENTRIES[id]))
    .map((id) => STORE_APP_ENTRIES[id]);

  const sorted = [...all].sort((a, b) => a.label.localeCompare(b.label));
  const groups = new Map<string, StartAppEntry[]>();

  for (const app of sorted) {
    const letter = app.label[0]?.toUpperCase() || '#';
    const existing = groups.get(letter) || [];
    existing.push(app);
    groups.set(letter, existing);
  }

  return {
    recentlyAdded,
    alphabetical: Array.from(groups.entries()).map(([letter, items]) => ({
      letter,
      items,
    })),
  };
}

export function buildRecommendedItems(
  installedApps: StoreAppId[],
  recentApps: AppId[],
): RecommendedEntry[] {
  const items: RecommendedEntry[] = [];
  const seenApps = new Set<AppId>();

  for (const storeId of [...installedApps].reverse()) {
    const meta = STORE_APP_ENTRIES[storeId];
    if (!meta) continue;
    items.push({
      key: `added-${storeId}`,
      title: meta.label,
      subtitle: 'Recently added',
      appId: storeId,
      badge: 'Recently added',
    });
    seenApps.add(storeId);
  }

  if (installedApps.length === 0) {
    items.push({
      key: 'discover-store-apps',
      title: 'Store Apps (Classblox, YT, Paint...)',
      subtitle: 'Microsoft Store · Ready to install',
      appId: 'store',
      badge: 'App',
    });
  }

  items.push({
    key: 'doc-notepad',
    title: 'Untitled.txt',
    subtitle: 'Notepad · Recently edited',
    appId: 'notepad',
    badge: 'File',
  });

  const allMap = new Map(getStartApps(installedApps).map((a) => [a.id, a]));
  for (const appId of recentApps) {
    if (seenApps.has(appId) || appId === 'notepad') continue;
    const entry = allMap.get(appId);
    if (!entry) continue;
    items.push({
      key: `recent-${appId}`,
      title: entry.label,
      subtitle: 'Recently opened',
      appId,
      badge: 'App',
    });
    seenApps.add(appId);
  }

  if (!seenApps.has('edge')) {
    items.push({
      key: 'rec-edge',
      title: 'Microsoft Edge',
      subtitle: 'Ultraviolet browser',
      appId: 'edge',
      badge: 'App',
    });
  }
  items.push({
    key: 'doc-proxy',
    title: 'proxy.json',
    subtitle: 'Documents\\Ultraviolet',
    appId: 'explorer',
    section: 'ultraviolet',
    badge: 'File',
  });
  items.push({
    key: 'sys-wifi',
    title: '0250-WIFI',
    subtitle: 'Connected · Managed policy',
    appId: 'settings',
    section: 'network',
    badge: 'System',
  });
  items.push({
    key: 'sys-personalize',
    title: 'Custom fonts & backgrounds',
    subtitle: 'Settings · Personalization',
    appId: 'settings',
    section: 'personalization',
    badge: 'System',
  });

  return items;
}

export function searchStartMenu(
  query: string,
  installedApps: StoreAppId[],
): {
  apps: StartAppEntry[];
  settingsAndFiles: RecommendedEntry[];
} {
  const q = query.trim().toLowerCase();
  const apps = getStartApps(installedApps);
  if (!q) {
    return { apps, settingsAndFiles: [] };
  }

  const matchedApps = apps.filter(
    (app) =>
      app.label.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q) ||
      app.id.toLowerCase().includes(q),
  );

  const quickTargets: RecommendedEntry[] = [
    {
      key: 's-wifi',
      title: 'Wi-Fi settings (0250-WIFI)',
      subtitle: 'Settings · Network & internet',
      appId: 'settings',
      section: 'network',
    },
    {
      key: 's-acc',
      title: 'Accounts & profile switcher',
      subtitle: 'Settings · Accounts',
      appId: 'settings',
      section: 'accounts',
    },
    {
      key: 's-pin',
      title: 'Sign-in options (Windows Hello PIN)',
      subtitle: 'Settings · Accounts',
      appId: 'settings',
      section: 'accounts',
    },
    {
      key: 's-theme',
      title: 'Custom backgrounds, themes & fonts',
      subtitle: 'Settings · Personalization',
      appId: 'settings',
      section: 'personalization',
    },
    {
      key: 's-proxy',
      title: 'proxy.json',
      subtitle: 'File Explorer · Ultraviolet config',
      appId: 'explorer',
      section: 'ultraviolet',
    },
    {
      key: 's-notes',
      title: 'Untitled.txt (Notes)',
      subtitle: 'Notepad · Text document',
      appId: 'notepad',
    },
  ];

  const matchedTargets = quickTargets.filter(
    (t) =>
      t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q),
  );

  return { apps: matchedApps, settingsAndFiles: matchedTargets };
}
