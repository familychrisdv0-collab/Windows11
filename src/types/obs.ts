export type ObsTransitionType = 'cut' | 'fade' | 'slide' | 'zoom' | 'wipe' | 'spin' | 'stinger';

export type ObsElementKind =
  | 'webcam'
  | 'screen'
  | 'image'
  | 'video'
  | 'text'
  | 'alert'
  | 'backdrop';

export interface ObsSceneElement {
  id: string;
  kind: ObsElementKind;
  label: string;
  visible: boolean;
  text?: string;
  accentHex: string;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPct: number;
  mediaUrl?: string;
  videoLoop?: boolean;
  videoMuted?: boolean;
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  opacity?: number;
}

export interface ObsScene {
  id: string;
  name: string;
  hotkey: string;
  elements: ObsSceneElement[];
}

export interface ObsBroadcastMeta {
  isLive: boolean;
  screenCaptureActive: boolean;
  streamTitle: string;
  streamerName: string;
  avatarMode: 'photo' | 'emoji';
  avatarUrl: string;
  avatarEmoji: string;
  startedAt: number | null;
  viewerCount: number;
  activeSceneId: string;
  transitionType: ObsTransitionType;
  transitionDurationMs: number;
  scenes: ObsScene[];
}

export interface ObsRecordingClip {
  id: string;
  title: string;
  sceneName: string;
  durationSec: number;
  createdAt: number;
  snapshotScene: ObsScene;
}

export interface StreamChatMessage {
  id: string;
  author: string;
  text: string;
  createdAt: number;
  isStreamer?: boolean;
}
