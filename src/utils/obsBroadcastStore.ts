import { GUEST_AVATAR_URL } from '../data/storeApps';
import type {
  ObsBroadcastMeta,
  ObsElementKind,
  ObsRecordingClip,
  ObsScene,
  ObsSceneElement,
  StreamChatMessage,
} from '../types/obs';

export const OBS_STREAM_STORAGE_KEY = 'win11_obs_broadcast_v1';
export const OBS_RECORDINGS_STORAGE_KEY = 'win11_obs_recordings_v1';
export const OBS_CHAT_STORAGE_KEY = 'win11_stream_loader_chat_v1';
export const OBS_STREAM_EVENT = 'obs-stream-update';

export const STREAM_EMOJI_OPTIONS = ['🎮', '🔥', '🚀', '😎', '🦊', '⚡', '🎧', '🌟', '🎬', '👾', '🏆', '🎵'];

export const OBS_FONT_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Segoe UI (Windows)', value: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif' },
  { label: 'Impact Display', value: 'Impact, "Arial Black", sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'Poppins', value: '"Poppins", system-ui, sans-serif' },
  { label: 'Space Grotesk', value: '"Space Grotesk", system-ui, sans-serif' },
  { label: 'Merriweather Serif', value: '"Merriweather", Georgia, serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: 'Comic Sans', value: '"Comic Sans MS", "Chalkboard SE", cursive' },
];

export const OBS_PRESET_IMAGES: Array<{ label: string; url: string }> = [
  { label: 'Windows 11 Bloom', url: '/src/assets/images/win11_main_bloom.jpg' },
  { label: 'Midnight Aurora', url: '/src/assets/images/wallpaper_midnight_aurora.svg' },
  { label: 'Emerald Peaks', url: '/src/assets/images/wallpaper_emerald_peaks.svg' },
  { label: 'Classblox Banner', url: '/src/assets/images/classblox_banner_1796793711699.jpg' },
];

export const OBS_PRESET_VIDEOS: Array<{ id: string; label: string }> = [
  { id: 'preset-video://neon-wave', label: 'Neon Synth Wave' },
  { id: 'preset-video://bloom-pulse', label: 'Windows Bloom Motion' },
  { id: 'preset-video://retro-grid', label: 'Retro Arcade Grid' },
];

export const DEFAULT_OBS_SCENES: ObsScene[] = [
  {
    id: 'scene-intro',
    name: 'Starting Soon',
    hotkey: '1',
    elements: [
      {
        id: 'el-intro-bg',
        kind: 'backdrop',
        label: 'Color Source (Studio Blue)',
        visible: true,
        accentHex: '#1D4ED8',
        xPct: 0,
        yPct: 0,
        widthPct: 100,
        heightPct: 100,
      },
      {
        id: 'el-intro-video',
        kind: 'video',
        label: 'Motion Background Video',
        visible: true,
        mediaUrl: 'preset-video://bloom-pulse',
        videoLoop: true,
        videoMuted: true,
        accentHex: '#38BDF8',
        xPct: 4,
        yPct: 6,
        widthPct: 92,
        heightPct: 88,
        opacity: 85,
      },
      {
        id: 'el-intro-text',
        kind: 'text',
        label: 'Text (GDI+): Stream Starting',
        visible: true,
        text: 'STREAM STARTING SOON · STAY TUNED',
        fontFamily: 'Impact, "Arial Black", sans-serif',
        fontSizePx: 26,
        fontWeight: 'bold',
        fontStyle: 'normal',
        accentHex: '#38BDF8',
        xPct: 10,
        yPct: 34,
        widthPct: 80,
        heightPct: 26,
      },
      {
        id: 'el-intro-alert',
        kind: 'alert',
        label: 'Browser Alert Box',
        visible: true,
        text: 'Recent Supporter: Alex_Win11 · Welcome to the stream!',
        accentHex: '#10B981',
        xPct: 18,
        yPct: 72,
        widthPct: 64,
        heightPct: 14,
      },
    ],
  },
  {
    id: 'scene-main',
    name: 'Gaming & Webcam',
    hotkey: '2',
    elements: [
      {
        id: 'el-main-screen',
        kind: 'screen',
        label: 'Display Capture (Regular Screen)',
        visible: true,
        text: 'Windows 11 Desktop · Display 1',
        accentHex: '#0EA5E9',
        xPct: 2,
        yPct: 4,
        widthPct: 96,
        heightPct: 92,
      },
      {
        id: 'el-main-cam',
        kind: 'webcam',
        label: 'Video Capture Device (Webcam)',
        visible: true,
        text: 'Creator Cam',
        accentHex: '#6366F1',
        xPct: 69,
        yPct: 57,
        widthPct: 27,
        heightPct: 35,
      },
      {
        id: 'el-main-text',
        kind: 'text',
        label: 'Text (GDI+): Lower Third',
        visible: true,
        text: 'LIVE ON [ST] STREAM LOADER',
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
        fontSizePx: 18,
        fontWeight: 'bold',
        fontStyle: 'normal',
        accentHex: '#F43F5E',
        xPct: 5,
        yPct: 80,
        widthPct: 56,
        heightPct: 13,
      },
    ],
  },
  {
    id: 'scene-brb',
    name: 'Be Right Back',
    hotkey: '3',
    elements: [
      {
        id: 'el-brb-img',
        kind: 'image',
        label: 'Image: Windows 11 Bloom',
        visible: true,
        mediaUrl: '/src/assets/images/win11_main_bloom.jpg',
        accentHex: '#6D28D9',
        xPct: 0,
        yPct: 0,
        widthPct: 100,
        heightPct: 100,
        opacity: 90,
      },
      {
        id: 'el-brb-text',
        kind: 'text',
        label: 'Text (GDI+): BRB Notice',
        visible: true,
        text: 'BE RIGHT BACK · GRABBING SNACKS',
        fontFamily: '"Space Grotesk", system-ui, sans-serif',
        fontSizePx: 24,
        fontWeight: 'bold',
        fontStyle: 'normal',
        accentHex: '#F59E0B',
        xPct: 12,
        yPct: 38,
        widthPct: 76,
        heightPct: 24,
      },
    ],
  },
];

export const INITIAL_OBS_BROADCAST: ObsBroadcastMeta = {
  isLive: false,
  screenCaptureActive: false,
  streamTitle: 'Live Stream from Windows 11 OBS Studio',
  streamerName: 'Guest',
  avatarMode: 'emoji',
  avatarUrl: GUEST_AVATAR_URL,
  avatarEmoji: '🎮',
  startedAt: null,
  viewerCount: 1,
  activeSceneId: DEFAULT_OBS_SCENES[0].id,
  transitionType: 'slide',
  transitionDurationMs: 420,
  scenes: DEFAULT_OBS_SCENES,
};

export function createObsElement(kind: ObsElementKind): ObsSceneElement {
  const uid = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (kind) {
    case 'webcam':
      return {
        id: uid,
        kind,
        label: 'Video Capture Device',
        visible: true,
        text: 'Webcam',
        accentHex: '#6366F1',
        xPct: 68,
        yPct: 56,
        widthPct: 27,
        heightPct: 35,
      };
    case 'screen':
      return {
        id: uid,
        kind,
        label: 'Display Capture',
        visible: true,
        text: 'Windows 11 Desktop · Display 1',
        accentHex: '#0284C7',
        xPct: 3,
        yPct: 5,
        widthPct: 94,
        heightPct: 90,
      };
    case 'image':
      return {
        id: uid,
        kind,
        label: 'Image (Picture)',
        visible: true,
        mediaUrl: OBS_PRESET_IMAGES[0].url,
        accentHex: '#38BDF8',
        xPct: 15,
        yPct: 14,
        widthPct: 48,
        heightPct: 48,
        opacity: 100,
      };
    case 'video':
      return {
        id: uid,
        kind,
        label: 'Media Source (Video)',
        visible: true,
        mediaUrl: OBS_PRESET_VIDEOS[0].id,
        videoLoop: true,
        videoMuted: true,
        accentHex: '#A855F7',
        xPct: 12,
        yPct: 14,
        widthPct: 56,
        heightPct: 56,
        opacity: 100,
      };
    case 'alert':
      return {
        id: uid,
        kind,
        label: 'Browser Alert Box',
        visible: true,
        text: 'New Live Alert · Thanks for watching!',
        accentHex: '#10B981',
        xPct: 16,
        yPct: 10,
        widthPct: 68,
        heightPct: 15,
      };
    case 'backdrop':
      return {
        id: uid,
        kind,
        label: 'Color Source',
        visible: true,
        accentHex: '#1E293B',
        xPct: 0,
        yPct: 0,
        widthPct: 100,
        heightPct: 100,
      };
    case 'text':
    default:
      return {
        id: uid,
        kind: 'text',
        label: 'Text (GDI+)',
        visible: true,
        text: 'CUSTOM TEXT OVERLAY',
        fontFamily: 'Impact, "Arial Black", sans-serif',
        fontSizePx: 24,
        fontWeight: 'bold',
        fontStyle: 'normal',
        accentHex: '#38BDF8',
        xPct: 12,
        yPct: 40,
        widthPct: 76,
        heightPct: 18,
      };
  }
}

export function loadObsBroadcast(): ObsBroadcastMeta {
  try {
    const raw = localStorage.getItem(OBS_STREAM_STORAGE_KEY);
    if (!raw) return INITIAL_OBS_BROADCAST;
    const parsed = JSON.parse(raw) as Partial<ObsBroadcastMeta>;
    const scenes =
      Array.isArray(parsed.scenes) && parsed.scenes.length > 0 ? parsed.scenes : DEFAULT_OBS_SCENES;
    const activeSceneId = scenes.some((s) => s.id === parsed.activeSceneId)
      ? (parsed.activeSceneId as string)
      : scenes[0].id;
    return {
      ...INITIAL_OBS_BROADCAST,
      ...parsed,
      scenes,
      activeSceneId,
    };
  } catch {
    return INITIAL_OBS_BROADCAST;
  }
}

export function saveObsBroadcast(meta: ObsBroadcastMeta): void {
  try {
    localStorage.setItem(OBS_STREAM_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OBS_STREAM_EVENT, { detail: meta }));
  }
}

export function normalizeHotkeyLabel(key: string): string {
  if (key === ' ' || key === 'Spacebar') return 'Space';
  const trimmed = key.trim();
  if (!trimmed) return '';
  return trimmed.length === 1 ? trimmed.toUpperCase() : trimmed;
}

export function findSceneByHotkey(scenes: ObsScene[], key: string): ObsScene | undefined {
  const normalized = normalizeHotkeyLabel(key).toLowerCase();
  if (!normalized) return undefined;
  return scenes.find((s) => s.hotkey && s.hotkey.trim().toLowerCase() === normalized);
}

export function loadObsRecordings(): ObsRecordingClip[] {
  try {
    const raw = localStorage.getItem(OBS_RECORDINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveObsRecordings(clips: ObsRecordingClip[]): void {
  try {
    localStorage.setItem(OBS_RECORDINGS_STORAGE_KEY, JSON.stringify(clips));
  } catch {
    // ignore storage errors
  }
}

export function loadStreamChat(): StreamChatMessage[] {
  try {
    const raw = localStorage.getItem(OBS_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStreamChat(messages: StreamChatMessage[]): void {
  try {
    localStorage.setItem(OBS_CHAT_STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // ignore storage errors
  }
}
