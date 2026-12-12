export type StoreAppId =
  | 'classblox'
  | 'yt'
  | 'paint'
  | 'clock'
  | 'minesweeper'
  | 'weather'
  | 'obs'
  | 'streamloader'
  | 'snake'
  | 'tictactoe'
  | 'piano'
  | 'music'
  | 'todo'
  | 'calendar'
  | 'minecraft'
  | 'mystery';

export type AppId =
  | 'settings'
  | 'store'
  | 'edge'
  | 'explorer'
  | 'calculator'
  | 'notepad'
  | 'terminal'
  | 'camera'
  | StoreAppId;

export type ThemeMode = 'light' | 'dark';

export type WallpaperId =
  | 'bloom-light'
  | 'bloom-dark'
  | 'sunset-glow'
  | 'emerald-peaks'
  | 'midnight-aurora'
  | 'custom';

export type WinFontId =
  | 'segoe'
  | 'inter'
  | 'jakarta'
  | 'poppins'
  | 'grotesk'
  | 'serif'
  | 'mono';

export type ProxyCodec = 'xor' | 'plain' | 'base64';

export interface UserProfile {
  firstName: string;
  lastName: string;
  avatarUrl: string;
}

export interface UvProxyConfig {
  prefix: string;
  bare: string;
  codec: ProxyCodec;
  enabled: boolean;
  stripFrameHeaders: boolean;
  searchEngine: string;
}

export interface EdgeBookmark {
  id: string;
  title: string;
  url: string;
}

export interface AccountSlot {
  id: string;
  profile: UserProfile;
  pinEnabled: boolean;
  pinCode: string;
  theme: ThemeMode;
  wallpaper: WallpaperId;
  customWallpaperUrl: string;
  fontFamily: WinFontId;
  installedApps: StoreAppId[];
}

export interface DesktopState {
  activeAccountId: string;
  accounts: AccountSlot[];
  profile: UserProfile;
  pinEnabled: boolean;
  pinCode: string;
  theme: ThemeMode;
  wallpaper: WallpaperId;
  customWallpaperUrl: string;
  fontFamily: WinFontId;
  installedApps: StoreAppId[];
  proxyConfig: UvProxyConfig;
  bookmarks: EdgeBookmark[];
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  initialSection?: string;
  initialUrl?: string;
}

export interface StoreAppMeta {
  id: StoreAppId;
  name: string;
  publisher: string;
  category: string;
  tagline: string;
  description: string;
  url?: string;
  bannerUrl: string;
  sizeLabel: string;
  rating: string;
  accentHex: string;
  requiresPin?: string;
}

export interface WifiNetwork {
  ssid: string;
  signal: number;
  secured: boolean;
  connected: boolean;
  managed: boolean;
}
