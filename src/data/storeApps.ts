import type { StoreAppMeta, WallpaperId, WifiNetwork, WinFontId } from '../types/os';

export const WINDOWS_11_LOGO = '/src/assets/images/windows11_logo.webp';
export const LOCK_SCREEN_WALLPAPER = '/src/assets/images/win11_lock_wallpaper.jpg';

export const WALLPAPERS: Record<
  Exclude<WallpaperId, 'custom'>,
  { id: Exclude<WallpaperId, 'custom'>; name: string; url: string; themeHint: 'light' | 'dark' }
> = {
  'bloom-light': {
    id: 'bloom-light',
    name: 'Windows 11 Bloom',
    url: '/src/assets/images/win11_main_bloom.jpg',
    themeHint: 'light',
  },
  'bloom-dark': {
    id: 'bloom-dark',
    name: 'Bloom Dark',
    url: '/src/assets/images/win11_dark_wallpaper_1796793710444.jpg',
    themeHint: 'dark',
  },
  'sunset-glow': {
    id: 'sunset-glow',
    name: 'Captured Motion',
    url: '/src/assets/images/wallpaper_sunset_glow.svg',
    themeHint: 'dark',
  },
  'emerald-peaks': {
    id: 'emerald-peaks',
    name: 'Glow Peaks',
    url: '/src/assets/images/wallpaper_emerald_peaks.svg',
    themeHint: 'dark',
  },
  'midnight-aurora': {
    id: 'midnight-aurora',
    name: 'Midnight Flow',
    url: '/src/assets/images/wallpaper_midnight_aurora.svg',
    themeHint: 'dark',
  },
};

export const WIN_FONTS: Array<{
  id: WinFontId;
  name: string;
  subtitle: string;
  cssFamily: string;
  displayFamily: string;
}> = [
  {
    id: 'segoe',
    name: 'Windows 11 (Segoe UI)',
    subtitle: 'Default Fluent system font',
    cssFamily: '"Segoe UI Variable", "Segoe UI", "DM Sans", system-ui, sans-serif',
    displayFamily: '"Segoe UI Variable Display", "Segoe UI", "Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'inter',
    name: 'Inter',
    subtitle: 'Crisp UI sans-serif',
    cssFamily: '"Inter", system-ui, sans-serif',
    displayFamily: '"Inter", system-ui, sans-serif',
  },
  {
    id: 'jakarta',
    name: 'Plus Jakarta Sans',
    subtitle: 'Clean geometric Windows look',
    cssFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    displayFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'poppins',
    name: 'Poppins',
    subtitle: 'Rounded modern style',
    cssFamily: '"Poppins", system-ui, sans-serif',
    displayFamily: '"Poppins", system-ui, sans-serif',
  },
  {
    id: 'grotesk',
    name: 'Space Grotesk',
    subtitle: 'Sharp tech display font',
    cssFamily: '"Space Grotesk", system-ui, sans-serif',
    displayFamily: '"Space Grotesk", system-ui, sans-serif',
  },
  {
    id: 'serif',
    name: 'Merriweather',
    subtitle: 'Classic editorial serif',
    cssFamily: '"Merriweather", Georgia, serif',
    displayFamily: '"Merriweather", Georgia, serif',
  },
  {
    id: 'mono',
    name: 'JetBrains Mono',
    subtitle: 'Developer monospace everywhere',
    cssFamily: '"JetBrains Mono", ui-monospace, monospace',
    displayFamily: '"JetBrains Mono", ui-monospace, monospace',
  },
];

export const GUEST_AVATAR_URL = '/src/assets/images/guest_avatar.svg';

export const AVATAR_PRESETS = [
  {
    id: 'guest',
    label: 'Guest',
    url: GUEST_AVATAR_URL,
  },
  {
    id: 'preset-1',
    label: 'Portrait',
    url: '/src/assets/images/avatar_preset_1_1796793710721.jpg',
  },
  {
    id: 'preset-2',
    label: 'Fluent Sphere',
    url: '/src/assets/images/avatar_preset_2_1796793709933.jpg',
  },
];

export const STORE_APPS: StoreAppMeta[] = [
  {
    id: 'obs',
    name: 'OBS Studio',
    publisher: 'OBS Project',
    category: 'Streaming & Video',
    tagline: 'Build scenes, add elements, assign hotkeys, record & stream live.',
    description:
      'Full live broadcast studio: create multi-element scenes, customize transition animations, bind keyboard hotkeys, record clips, and stream live directly to [ST] Stream Loader.',
    bannerUrl: '/src/assets/images/banner_obs.svg',
    sizeLabel: '112.4 MB',
    rating: '4.9',
    accentHex: '#38BDF8',
  },
  {
    id: 'streamloader',
    name: '[ST] Stream Loader',
    publisher: 'ST Media Labs',
    category: 'Streaming & Video',
    tagline: 'Watch live broadcasts launched straight from OBS Studio.',
    description:
      'Tune in to your live OBS Studio streams with your custom streamer name, photo or emoji badge, real-time animated scene switches, and live viewer chat.',
    bannerUrl: '/src/assets/images/banner_streamloader.svg',
    sizeLabel: '42.0 MB',
    rating: '4.9',
    accentHex: '#F43F5E',
  },
  {
    id: 'classblox',
    name: 'Classblox',
    publisher: 'Classblox Studio',
    category: 'Games & Creative',
    tagline: 'Launch Classblox directly as a native Windows 11 desktop app.',
    description:
      'Access Classblox seamlessly inside a native Windows 11 desktop application window.',
    url: 'https://classbloxc.netlify.app',
    bannerUrl: '/src/assets/images/classblox_banner_1796793711699.jpg',
    sizeLabel: '48.2 MB',
    rating: '4.8',
    accentHex: '#0067C0',
  },
  {
    id: 'minecraft',
    name: 'Minecraft',
    publisher: 'Chris Studio',
    category: 'Games & Creative',
    tagline: 'Explore, mine, and build voxel worlds right inside Windows 11.',
    description:
      'Play Minecraft directly inside a native Windows 11 desktop application window with full voxel crafting and exploration.',
    url: 'https://chris-minecraft.netlify.app',
    bannerUrl: '/src/assets/images/banner_minecraft.svg',
    sizeLabel: '86.4 MB',
    rating: '4.9',
    accentHex: '#16A34A',
  },
  {
    id: 'yt',
    name: 'YT',
    publisher: 'Stream Media Corp',
    category: 'Entertainment',
    tagline: 'Watch YouTube in a clean, distraction-free Windows 11 app window.',
    description:
      'Stream videos, music, and creator channels from YouTube.com inside an integrated Windows 11 desktop container.',
    url: 'https://www.youtube.com',
    bannerUrl: '/src/assets/images/yt_banner_1796793710837.jpg',
    sizeLabel: '34.6 MB',
    rating: '4.9',
    accentHex: '#C42B1C',
  },
  {
    id: 'paint',
    name: 'Paint',
    publisher: 'Microsoft Corporation',
    category: 'Creativity',
    tagline: 'Draw, sketch, paint shapes, and export crisp PNG artwork.',
    description:
      'Classic Windows 11 Paint reimagined with smooth brush strokes, shapes, eraser, color swatches, and instant PNG saving.',
    bannerUrl: '/src/assets/images/banner_paint.svg',
    sizeLabel: '26.4 MB',
    rating: '4.8',
    accentHex: '#7C3AED',
  },
  {
    id: 'minesweeper',
    name: 'Minesweeper',
    publisher: 'Microsoft Casual Games',
    category: 'Games & Creative',
    tagline: 'Uncover every safe tile and flag hidden mines without detonating.',
    description:
      'Authentic Windows Minesweeper featuring Beginner & Intermediate boards, safe first-click protection, flag mode, and live timer.',
    bannerUrl: '/src/assets/images/banner_minesweeper.svg',
    sizeLabel: '18.5 MB',
    rating: '4.9',
    accentHex: '#2563EB',
  },
  {
    id: 'snake',
    name: 'Snake Arcade',
    publisher: 'Retro Windows Studio',
    category: 'Games & Creative',
    tagline: 'Classic fast-paced Snake with speed modes and local high scores.',
    description:
      'Guide your neon snake, grab targets without colliding with walls or yourself, and climb your personal best score.',
    bannerUrl: '/src/assets/images/banner_snake.svg',
    sizeLabel: '12.1 MB',
    rating: '4.8',
    accentHex: '#10B981',
  },
  {
    id: 'tictactoe',
    name: 'Tic-Tac-Toe AI',
    publisher: 'Microsoft Casual Games',
    category: 'Games & Creative',
    tagline: 'Play vs smart CPU opponent or pass-and-play 2P rounds.',
    description:
      'Quick strategic matches with Easy AI, Unbeatable Minimax AI, or local 2-player scoreboard tracking.',
    bannerUrl: '/src/assets/images/banner_tictactoe.svg',
    sizeLabel: '9.8 MB',
    rating: '4.7',
    accentHex: '#6366F1',
  },
  {
    id: 'piano',
    name: 'Synth Studio',
    publisher: 'Fluent Audio Labs',
    category: 'Entertainment',
    tagline: 'Play real polyphonic piano keys & synth waveforms with keyboard.',
    description:
      'Interactive multi-octave piano and synthesizer powered by real Web Audio synthesis with Sine, Triangle, Sawtooth, and Square voices.',
    bannerUrl: '/src/assets/images/banner_piano.svg',
    sizeLabel: '29.3 MB',
    rating: '4.9',
    accentHex: '#0EA5E9',
  },
  {
    id: 'music',
    name: 'Groove Music',
    publisher: 'Microsoft Corporation',
    category: 'Entertainment',
    tagline: 'Play generative chill beats & ambient tracks with live EQ bars.',
    description:
      'Listen to built-in lo-fi, synthwave, and focus instrumentals synthesized live with animated frequency visualizers.',
    bannerUrl: '/src/assets/images/banner_music.svg',
    sizeLabel: '24.5 MB',
    rating: '4.7',
    accentHex: '#8B5CF6',
  },
  {
    id: 'todo',
    name: 'Microsoft To Do',
    publisher: 'Microsoft Corporation',
    category: 'Utilities',
    tagline: 'Organize My Day tasks, starred items, and daily checklists.',
    description:
      'Stay focused with clean daily task lists, importance stars, completion tracking, and automatic local persistence.',
    bannerUrl: '/src/assets/images/banner_todo.svg',
    sizeLabel: '16.9 MB',
    rating: '4.8',
    accentHex: '#2563EB',
  },
  {
    id: 'calendar',
    name: 'Calendar',
    publisher: 'Microsoft Corporation',
    category: 'Utilities',
    tagline: 'Interactive Windows monthly calendar with custom event reminders.',
    description:
      'Browse months, jump to Today, add color-coded events on any date, and inspect your upcoming schedule.',
    bannerUrl: '/src/assets/images/banner_calendar.svg',
    sizeLabel: '19.4 MB',
    rating: '4.7',
    accentHex: '#0284C7',
  },
  {
    id: 'clock',
    name: 'Clock',
    publisher: 'Microsoft Corporation',
    category: 'Utilities',
    tagline: 'Focus countdown timer, stopwatch with laps, and world clocks.',
    description:
      'Stay productive with Windows Clock: run focus timers with chime alerts, track stopwatch laps, and check global time zones.',
    bannerUrl: '/src/assets/images/banner_clock.svg',
    sizeLabel: '14.2 MB',
    rating: '4.7',
    accentHex: '#0284C7',
  },
  {
    id: 'weather',
    name: 'Weather',
    publisher: 'Microsoft Corporation',
    category: 'Utilities',
    tagline: 'Live local conditions, hourly outlook, and 5-day weather forecast.',
    description:
      'Check clear forecasts, wind speed, UV index, and multi-city temperatures inside a clean Windows 11 Weather experience.',
    bannerUrl: '/src/assets/images/banner_weather.svg',
    sizeLabel: '21.8 MB',
    rating: '4.7',
    accentHex: '#0EA5E9',
  },
  {
    id: 'mystery',
    name: '???',
    publisher: 'Unknown',
    category: 'Utilities',
    tagline: 'PIN-protected cross-device cursor, typing & message bridge.',
    description:
      'Protected laptop-to-laptop bridge. Create a pairing code on one device, enter it on a second laptop, then seamlessly move your cursor across screens, switch typing with Tab+Enter+2, or broadcast big popups with Ctrl+2.',
    bannerUrl: '/src/assets/images/banner_mystery.svg',
    sizeLabel: '14.7 MB',
    rating: '5.0',
    accentHex: '#6366F1',
    requiresPin: '2117',
  },
];

export const WIFI_NETWORKS: WifiNetwork[] = [
  {
    ssid: '0250-WIFI',
    signal: 100,
    secured: true,
    connected: true,
    managed: true,
  },
  {
    ssid: 'CCSD-Guest',
    signal: 82,
    secured: true,
    connected: false,
    managed: false,
  },
  {
    ssid: 'Studio-5G',
    signal: 68,
    secured: true,
    connected: false,
    managed: false,
  },
  {
    ssid: 'Campus-Open',
    signal: 45,
    secured: false,
    connected: false,
    managed: false,
  },
];

export const DEFAULT_BOOKMARKS = [
  {
    id: 'bm-classblox',
    title: 'Classblox',
    url: 'https://classbloxc.netlify.app',
  },
  {
    id: 'bm-youtube',
    title: 'YouTube',
    url: 'https://www.youtube.com',
  },
  {
    id: 'bm-wikipedia',
    title: 'Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Windows_11',
  },
];

export function resolveWallpaperUrl(wallpaper: WallpaperId, customWallpaperUrl?: string): string {
  if (wallpaper === 'custom' && customWallpaperUrl?.trim()) {
    return customWallpaperUrl;
  }
  if (wallpaper !== 'custom' && WALLPAPERS[wallpaper]) {
    return WALLPAPERS[wallpaper].url;
  }
  return WALLPAPERS['bloom-light'].url;
}

export function resolveFontPreset(fontFamily: WinFontId) {
  return WIN_FONTS.find((f) => f.id === fontFamily) || WIN_FONTS[0];
}
