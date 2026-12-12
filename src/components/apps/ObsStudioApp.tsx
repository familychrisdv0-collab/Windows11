import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Bold,
  Camera,
  Check,
  Columns2,
  Disc,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Italic,
  Keyboard,
  Layers,
  Mic,
  Minus,
  Monitor,
  Palette,
  Plus,
  Radio,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AVATAR_PRESETS } from '../../data/storeApps';
import type {
  ObsBroadcastMeta,
  ObsElementKind,
  ObsRecordingClip,
  ObsScene,
  ObsTransitionType,
} from '../../types/obs';
import type { AppId, UserProfile } from '../../types/os';
import {
  DEFAULT_OBS_SCENES,
  OBS_FONT_OPTIONS,
  OBS_PRESET_IMAGES,
  OBS_PRESET_VIDEOS,
  STREAM_EMOJI_OPTIONS,
  createObsElement,
  findSceneByHotkey,
  loadObsBroadcast,
  loadObsRecordings,
  normalizeHotkeyLabel,
  saveObsBroadcast,
  saveObsRecordings,
} from '../../utils/obsBroadcastStore';
import { ObsStageCanvas } from './ObsStageCanvas';

interface ObsStudioAppProps {
  profile: UserProfile;
  onLaunchApp?: (appId: AppId) => void;
}

const TRANSITION_OPTIONS: Array<{ id: ObsTransitionType; label: string }> = [
  { id: 'cut', label: 'Cut' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide', label: 'Slide' },
  { id: 'stinger', label: 'Stinger' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'wipe', label: 'Wipe' },
  { id: 'spin', label: 'Spin' },
];

const SOURCE_TYPES: Array<{
  kind: ObsElementKind;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  { kind: 'image', label: 'Image (Picture)', desc: 'Upload or pick picture overlays', icon: <ImageIcon className="w-3.5 h-3.5 text-sky-400" /> },
  { kind: 'screen', label: 'Display Capture', desc: 'Show regular desktop screen', icon: <Monitor className="w-3.5 h-3.5 text-emerald-400" /> },
  { kind: 'webcam', label: 'Video Capture Device', desc: 'Webcam or creator avatar', icon: <Camera className="w-3.5 h-3.5 text-indigo-400" /> },
  { kind: 'text', label: 'Text (GDI+)', desc: 'Custom text with font picker', icon: <Type className="w-3.5 h-3.5 text-amber-400" /> },
  { kind: 'video', label: 'Media Source (Video)', desc: 'Play local or looping video', icon: <Film className="w-3.5 h-3.5 text-purple-400" /> },
  { kind: 'alert', label: 'Browser Alert Box', desc: 'Live supporter alerts', icon: <Bell className="w-3.5 h-3.5 text-teal-400" /> },
  { kind: 'backdrop', label: 'Color Source', desc: 'Solid / gradient backdrop', icon: <Palette className="w-3.5 h-3.5 text-rose-400" /> },
];

const ACCENT_SWATCHES = ['#38BDF8', '#6366F1', '#10B981', '#F43F5E', '#F59E0B', '#A855F7'];

function formatClockSeconds(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getSourceIcon(kind: ObsElementKind) {
  switch (kind) {
    case 'image':
      return <ImageIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    case 'screen':
      return <Monitor className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'webcam':
      return <Camera className="w-3.5 h-3.5 text-indigo-400 shrink-0" />;
    case 'text':
      return <Type className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    case 'video':
      return <Film className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
    case 'alert':
      return <Bell className="w-3.5 h-3.5 text-teal-400 shrink-0" />;
    case 'backdrop':
    default:
      return <Palette className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
  }
}

export const ObsStudioApp: React.FC<ObsStudioAppProps> = ({ profile, onLaunchApp }) => {
  const defaultName = `${profile.firstName} ${profile.lastName}`.trim() || 'Guest';

  const [broadcast, setBroadcast] = useState<ObsBroadcastMeta>(() => {
    const loaded = loadObsBroadcast();
    return {
      ...loaded,
      streamerName: loaded.isLive ? loaded.streamerName : defaultName,
      avatarUrl: loaded.isLive ? loaded.avatarUrl : profile.avatarUrl,
    };
  });

  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [newSceneName, setNewSceneName] = useState('');
  const [showAddSceneInput, setShowAddSceneInput] = useState(false);
  const [showAddSourceMenu, setShowAddSourceMenu] = useState(false);
  const [capturingHotkeySceneId, setCapturingHotkeySceneId] = useState<string | null>(null);

  // Authentic OBS Studio Mode (Preview vs Program) & Menu bar
  const [studioMode, setStudioMode] = useState(false);
  const [previewSceneId, setPreviewSceneId] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | 'view' | null>(null);
  const [showAudioMixer, setShowAudioMixer] = useState(true);

  // Audio Mixer tracks
  const [desktopVol, setDesktopVol] = useState(82);
  const [desktopMuted, setDesktopMuted] = useState(false);
  const [micVol, setMicVol] = useState(74);
  const [micMuted, setMicMuted] = useState(false);

  // Real optional Webcam MediaStream (Screen Share captures the in-app Windows 11 Desktop)
  const [liveWebcamStream, setLiveWebcamStream] = useState<MediaStream | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const webcamStreamRef = useRef<MediaStream | null>(null);

  // Recording & Stream timers
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [recordings, setRecordings] = useState<ObsRecordingClip[]>(() => loadObsRecordings());
  const [showRecordingsModal, setShowRecordingsModal] = useState(false);

  // Go Live Setup Dialog state
  const [goLiveModalOpen, setGoLiveModalOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState(broadcast.streamTitle);
  const [draftName, setDraftName] = useState(broadcast.streamerName || defaultName);
  const [draftAvatarMode, setDraftAvatarMode] = useState<'photo' | 'emoji'>(broadcast.avatarMode);
  const [draftEmoji, setDraftEmoji] = useState(broadcast.avatarEmoji || '🎮');
  const [draftAvatarUrl, setDraftAvatarUrl] = useState(broadcast.avatarUrl || profile.avatarUrl);
  const [setupError, setSetupError] = useState<string | null>(null);

  const programScene =
    broadcast.scenes.find((s) => s.id === broadcast.activeSceneId) || broadcast.scenes[0];
  const editScene =
    studioMode && previewSceneId
      ? broadcast.scenes.find((s) => s.id === previewSceneId) || programScene
      : programScene;
  const selectedElement =
    editScene?.elements.find((el) => el.id === selectedElementId) || null;

  useEffect(() => {
    return () => {
      webcamStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const commitBroadcast = useCallback((updater: (prev: ObsBroadcastMeta) => ObsBroadcastMeta) => {
    setBroadcast((prev) => {
      const next = updater(prev);
      saveObsBroadcast(next);
      return next;
    });
  }, []);

  // Hotkey listener: capture hotkey assignment OR trigger scene switch via hotkey!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (capturingHotkeySceneId) {
        e.preventDefault();
        if (e.key === 'Escape') {
          setCapturingHotkeySceneId(null);
          return;
        }
        const label = normalizeHotkeyLabel(e.key);
        commitBroadcast((prev) => ({
          ...prev,
          scenes: prev.scenes.map((s) =>
            s.id === capturingHotkeySceneId
              ? { ...s, hotkey: label }
              : s.hotkey.toLowerCase() === label.toLowerCase()
                ? { ...s, hotkey: '' }
                : s,
          ),
        }));
        setCapturingHotkeySceneId(null);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || goLiveModalOpen) return;

      const matched = findSceneByHotkey(broadcast.scenes, e.key);
      if (matched && matched.id !== broadcast.activeSceneId) {
        e.preventDefault();
        setSelectedElementId(null);
        if (studioMode) {
          setPreviewSceneId(matched.id);
        }
        commitBroadcast((prev) => ({
          ...prev,
          activeSceneId: matched.id,
        }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    capturingHotkeySceneId,
    broadcast.scenes,
    broadcast.activeSceneId,
    goLiveModalOpen,
    studioMode,
    commitBroadcast,
  ]);

  useEffect(() => {
    if (!isRecording) return;
    const t = window.setInterval(() => setRecSeconds((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [isRecording]);

  useEffect(() => {
    if (!broadcast.isLive || !broadcast.startedAt) {
      setLiveSeconds(0);
      return;
    }
    const updateElapsed = () => {
      setLiveSeconds(Math.max(0, Math.floor((Date.now() - (broadcast.startedAt || Date.now())) / 1000)));
    };
    updateElapsed();
    const t = window.setInterval(updateElapsed, 1000);
    return () => window.clearInterval(t);
  }, [broadcast.isLive, broadcast.startedAt]);

  const handleSelectScene = (sceneId: string) => {
    setSelectedElementId(null);
    if (studioMode) {
      setPreviewSceneId(sceneId);
    } else {
      commitBroadcast((prev) => ({ ...prev, activeSceneId: sceneId }));
    }
  };

  const handleStudioTransition = () => {
    const targetId = previewSceneId || programScene.id;
    commitBroadcast((prev) => ({ ...prev, activeSceneId: targetId }));
  };

  const handleAddScene = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newSceneName.trim() || `Scene ${broadcast.scenes.length + 1}`;
    const nextHotkey =
      broadcast.scenes.length < 9 &&
      !broadcast.scenes.some((s) => s.hotkey === String(broadcast.scenes.length + 1))
        ? String(broadcast.scenes.length + 1)
        : '';

    const created: ObsScene = {
      id: `scene-${Date.now()}`,
      name,
      hotkey: nextHotkey,
      elements: [createObsElement('screen'), createObsElement('text')],
    };

    commitBroadcast((prev) => ({
      ...prev,
      scenes: [...prev.scenes, created],
      activeSceneId: studioMode ? prev.activeSceneId : created.id,
    }));
    if (studioMode) setPreviewSceneId(created.id);
    setNewSceneName('');
    setShowAddSceneInput(false);
    setSelectedElementId(null);
  };

  const handleDeleteScene = (sceneId: string) => {
    if (broadcast.scenes.length <= 1) return;
    commitBroadcast((prev) => {
      const remaining = prev.scenes.filter((s) => s.id !== sceneId);
      const nextActive =
        prev.activeSceneId === sceneId ? remaining[0].id : prev.activeSceneId;
      return {
        ...prev,
        scenes: remaining,
        activeSceneId: nextActive,
      };
    });
    if (previewSceneId === sceneId) setPreviewSceneId(null);
    setSelectedElementId(null);
  };

  const handleAddElement = (kind: ObsElementKind) => {
    const el = createObsElement(kind);
    const targetSceneId = editScene.id;
    commitBroadcast((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) =>
        s.id === targetSceneId ? { ...s, elements: [...s.elements, el] } : s,
      ),
    }));
    setSelectedElementId(el.id);
    setShowAddSourceMenu(false);
  };

  const handleMoveElement = (elId: string, dir: -1 | 1) => {
    const targetSceneId = editScene.id;
    commitBroadcast((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) => {
        if (s.id !== targetSceneId) return s;
        const idx = s.elements.findIndex((e) => e.id === elId);
        if (idx < 0) return s;
        const swap = idx + dir;
        if (swap < 0 || swap >= s.elements.length) return s;
        const copy = [...s.elements];
        [copy[idx], copy[swap]] = [copy[swap], copy[idx]];
        return { ...s, elements: copy };
      }),
    }));
  };

  const handleUpdateElement = useCallback(
    (elId: string, patch: Partial<ObsScene['elements'][number]>) => {
      const targetSceneId = editScene.id;
      commitBroadcast((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) =>
          s.id === targetSceneId
            ? {
                ...s,
                elements: s.elements.map((e) => (e.id === elId ? { ...e, ...patch } : e)),
              }
            : s,
        ),
      }));
    },
    [commitBroadcast, editScene.id],
  );

  const handleCanvasDragMove = useCallback(
    (id: string, xPct: number, yPct: number) => {
      handleUpdateElement(id, { xPct, yPct });
    },
    [handleUpdateElement],
  );

  const handleRemoveElement = (elId: string) => {
    const targetSceneId = editScene.id;
    commitBroadcast((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) =>
        s.id === targetSceneId
          ? { ...s, elements: s.elements.filter((e) => e.id !== elId) }
          : s,
      ),
    }));
    if (selectedElementId === elId) setSelectedElementId(null);
  };

  const handleUploadPictureForElement = (elId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        handleUpdateElement(elId, {
          mediaUrl: canvas.toDataURL('image/jpeg', 0.85),
          label: `Image: ${file.name.slice(0, 24)}`,
        });
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleUploadVideoForElement = (elId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    handleUpdateElement(elId, {
      mediaUrl: blobUrl,
      label: `Video: ${file.name.slice(0, 24)}`,
    });
  };

  const handleToggleShareScreen = () => {
    commitBroadcast((prev) => {
      const nextActive = !prev.screenCaptureActive;
      const targetId = editScene.id;
      let scenes = prev.scenes;
      if (nextActive) {
        scenes = prev.scenes.map((s) => {
          if (s.id !== targetId) return s;
          const hasScreen = s.elements.some((el) => el.kind === 'screen');
          if (!hasScreen) {
            return {
              ...s,
              elements: [createObsElement('screen'), ...s.elements],
            };
          }
          return {
            ...s,
            elements: s.elements.map((el) =>
              el.kind === 'screen' ? { ...el, visible: true } : el,
            ),
          };
        });
      }
      return {
        ...prev,
        screenCaptureActive: nextActive,
        scenes,
      };
    });
    setMediaNotice(null);
  };

  const handleToggleWebcamCapture = async () => {
    if (liveWebcamStream) {
      liveWebcamStream.getTracks().forEach((t) => t.stop());
      webcamStreamRef.current = null;
      setLiveWebcamStream(null);
      setMediaNotice(null);
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaNotice('Camera API unavailable here — using creator avatar frame.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      webcamStreamRef.current = stream;
      setLiveWebcamStream(stream);
      setMediaNotice(null);
    } catch {
      setMediaNotice('Camera permission blocked or unavailable — showing avatar frame.');
    }
  };

  const handleToggleRecording = () => {
    if (!isRecording) {
      setRecSeconds(0);
      setIsRecording(true);
    } else {
      setIsRecording(false);
      const clip: ObsRecordingClip = {
        id: `rec-${Date.now()}`,
        title: `${programScene.name} Recording`,
        sceneName: programScene.name,
        durationSec: Math.max(1, recSeconds),
        createdAt: Date.now(),
        snapshotScene: programScene,
      };
      const updated = [clip, ...recordings].slice(0, 12);
      setRecordings(updated);
      saveObsRecordings(updated);
    }
  };

  const handleClickStreamButton = () => {
    if (broadcast.isLive) {
      commitBroadcast((prev) => ({
        ...prev,
        isLive: false,
        startedAt: null,
      }));
      return;
    }
    setDraftTitle(broadcast.streamTitle || 'Live Stream from Windows 11 OBS Studio');
    setDraftName(broadcast.streamerName || defaultName);
    setDraftAvatarMode(broadcast.avatarMode || 'emoji');
    setDraftEmoji(broadcast.avatarEmoji || '🎮');
    setDraftAvatarUrl(broadcast.avatarUrl || profile.avatarUrl);
    setSetupError(null);
    setGoLiveModalOpen(true);
  };

  const handleConfirmGoLive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim()) {
      setSetupError('Please enter your streamer name.');
      return;
    }
    setSetupError(null);
    commitBroadcast((prev) => ({
      ...prev,
      isLive: true,
      streamTitle: draftTitle.trim() || `${draftName.trim()}'s Live Stream`,
      streamerName: draftName.trim(),
      avatarMode: draftAvatarMode,
      avatarEmoji: draftEmoji,
      avatarUrl: draftAvatarUrl,
      startedAt: Date.now(),
      viewerCount: Math.max(12, prev.viewerCount || 18),
    }));
    setGoLiveModalOpen(false);
  };

  const handleUploadStreamPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 96;
        canvas.height = 96;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const size = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          (img.width - size) / 2,
          (img.height - size) / 2,
          size,
          size,
          0,
          0,
          96,
          96,
        );
        setDraftAvatarUrl(canvas.toDataURL('image/jpeg', 0.8));
        setDraftAvatarMode('photo');
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="flex-1 min-h-0 flex flex-col bg-[#1D1F27] text-[#E4E6EB] select-none text-xs"
      onClick={() => {
        if (openMenu) setOpenMenu(null);
        if (showAddSourceMenu) setShowAddSourceMenu(false);
      }}
    >
      {/* Classic OBS Studio Menu Bar */}
      <div className="shrink-0 h-8 px-2.5 bg-[#262933] border-b border-[#343746] flex items-center justify-between gap-2 relative z-30">
        <div className="flex items-center gap-1">
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((m) => (m === 'file' ? null : 'file'));
              }}
              className="px-2 py-1 rounded-[3px] hover:bg-white/10 text-[11px] font-medium"
            >
              File
            </button>
            {openMenu === 'file' && (
              <div className="absolute left-0 top-full mt-0.5 w-44 rounded-[4px] bg-[#262933] border border-[#3E4252] shadow-xl py-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setShowRecordingsModal(true);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  Show Recordings ({recordings.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commitBroadcast((prev) => ({
                      ...prev,
                      scenes: DEFAULT_OBS_SCENES,
                      activeSceneId: DEFAULT_OBS_SCENES[0].id,
                    }));
                    setSelectedElementId(null);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  Reset Default Scenes
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((m) => (m === 'edit' ? null : 'edit'));
              }}
              className="px-2 py-1 rounded-[3px] hover:bg-white/10 text-[11px] font-medium"
            >
              Edit
            </button>
            {openMenu === 'edit' && (
              <div className="absolute left-0 top-full mt-0.5 w-44 rounded-[4px] bg-[#262933] border border-[#3E4252] shadow-xl py-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedElement) {
                      handleUpdateElement(selectedElement.id, {
                        xPct: Math.max(0, Math.round((100 - selectedElement.widthPct) / 2)),
                        yPct: Math.max(0, Math.round((100 - selectedElement.heightPct) / 2)),
                      });
                    }
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  Center Selected Source
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleAddElement('image');
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  Add Picture Source
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleAddElement('text');
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  Add Text (GDI+)
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((m) => (m === 'view' ? null : 'view'));
              }}
              className="px-2 py-1 rounded-[3px] hover:bg-white/10 text-[11px] font-medium"
            >
              View
            </button>
            {openMenu === 'view' && (
              <div className="absolute left-0 top-full mt-0.5 w-44 rounded-[4px] bg-[#262933] border border-[#3E4252] shadow-xl py-1 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setStudioMode((s) => !s);
                    setPreviewSceneId(programScene.id);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  {studioMode ? '✓ Studio Mode' : 'Studio Mode'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAudioMixer((m) => !m);
                    setOpenMenu(null);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#3B5998] text-[11px]"
                >
                  {showAudioMixer ? '✓ Audio Mixer Dock' : 'Audio Mixer Dock'}
                </button>
              </div>
            )}
          </div>

          <span className="hidden sm:inline text-slate-400 text-[11px] ml-2">
            Scene: <strong className="text-white">{programScene.name}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isRecording && (
            <span className="px-2 py-0.5 rounded-[3px] bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-[11px] tabular-nums">
              REC {formatClockSeconds(recSeconds)}
            </span>
          )}
          {broadcast.isLive && (
            <span className="px-2 py-0.5 rounded-[3px] bg-red-600/25 text-red-300 border border-red-500/40 font-mono text-[11px] tabular-nums flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              LIVE {formatClockSeconds(liveSeconds)}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleShareScreen}
            className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              broadcast.screenCaptureActive
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-[#363945] hover:bg-[#434756] text-slate-100'
            }`}
          >
            <Monitor className="w-3 h-3" />
            <span>{broadcast.screenCaptureActive ? 'Stop Share Screen' : 'Share Screen'}</span>
          </button>
          {onLaunchApp && (
            <button
              type="button"
              onClick={() => onLaunchApp('streamloader')}
              className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                broadcast.isLive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-[#363945] hover:bg-[#434756] text-slate-100'
              }`}
            >
              <ExternalLink className="w-3 h-3" />
              <span>
                {broadcast.isLive ? 'Watch Live on [ST] Stream Loader' : 'Open [ST] Stream Loader'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main OBS Preview Stage (Single Program OR Studio Mode Dual Preview/Program) */}
      <div className="p-2.5 bg-[#16181E] border-b border-[#343746] flex flex-col items-center gap-2 shrink-0">
        {mediaNotice && (
          <div className="w-full max-w-[780px] px-3 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200 flex items-center justify-between">
            <span>{mediaNotice}</span>
            <button type="button" onClick={() => setMediaNotice(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {studioMode ? (
          <div className="w-full max-w-[920px] grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-center text-sky-400">
                Preview: {editScene.name} (Click &amp; drag elements)
              </div>
              <ObsStageCanvas
                scene={editScene}
                transitionType={broadcast.transitionType}
                transitionDurationMs={broadcast.transitionDurationMs}
                streamerName={broadcast.streamerName || defaultName}
                avatarMode={broadcast.avatarMode}
                avatarUrl={broadcast.avatarUrl || profile.avatarUrl}
                avatarEmoji={broadcast.avatarEmoji}
                selectedElementId={selectedElementId}
                onSelectElement={(id) => setSelectedElementId(id || null)}
                onMoveElementPct={handleCanvasDragMove}
                screenCaptureActive={broadcast.screenCaptureActive}
                liveWebcamStream={liveWebcamStream}
                compactHud
              />
            </div>

            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={handleStudioTransition}
                className="px-3 py-2 rounded-[4px] bg-[#363945] hover:bg-[#464A5A] border border-white/10 text-[11px] font-semibold text-white"
              >
                Transition &rarr;
              </button>
              <span className="text-[10px] text-slate-400 capitalize">
                {broadcast.transitionType} ({broadcast.transitionDurationMs}ms)
              </span>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-center text-rose-400">
                Program: {programScene.name}
              </div>
              <ObsStageCanvas
                scene={programScene}
                transitionType={broadcast.transitionType}
                transitionDurationMs={broadcast.transitionDurationMs}
                streamerName={broadcast.streamerName || defaultName}
                avatarMode={broadcast.avatarMode}
                avatarUrl={broadcast.avatarUrl || profile.avatarUrl}
                avatarEmoji={broadcast.avatarEmoji}
                isLive={broadcast.isLive}
                isRecording={isRecording}
                screenCaptureActive={broadcast.screenCaptureActive}
                liveWebcamStream={liveWebcamStream}
              />
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[610px]">
            <ObsStageCanvas
              scene={programScene}
              transitionType={broadcast.transitionType}
              transitionDurationMs={broadcast.transitionDurationMs}
              streamerName={broadcast.streamerName || defaultName}
              avatarMode={broadcast.avatarMode}
              avatarUrl={broadcast.avatarUrl || profile.avatarUrl}
              avatarEmoji={broadcast.avatarEmoji}
              isLive={broadcast.isLive}
              isRecording={isRecording}
              selectedElementId={selectedElementId}
              onSelectElement={(id) => setSelectedElementId(id || null)}
              onMoveElementPct={handleCanvasDragMove}
              screenCaptureActive={broadcast.screenCaptureActive}
              liveWebcamStream={liveWebcamStream}
            />
          </div>
        )}

        {/* Selected Source Context Property Bar (Picture, Screen, Webcam, Text Font, Video) */}
        {selectedElement && (
          <div className="w-full max-w-[920px] px-3 py-2 rounded-[4px] bg-[#242731] border border-[#3B3E4D] flex flex-wrap items-center gap-3 text-[11px]">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              {getSourceIcon(selectedElement.kind)}
              <span className="truncate max-w-[160px]">{selectedElement.label}</span>
            </div>

            {/* Text (GDI+) Font, Size, Style, Text Content */}
            {selectedElement.kind === 'text' && (
              <>
                <input
                  type="text"
                  value={selectedElement.text || ''}
                  onChange={(e) => handleUpdateElement(selectedElement.id, { text: e.target.value })}
                  placeholder="Text content..."
                  maxLength={80}
                  className="w-40 px-2 py-1 rounded-[3px] bg-[#16181E] border border-[#3E4252] text-white"
                />
                <select
                  aria-label="Text font family"
                  value={selectedElement.fontFamily || OBS_FONT_OPTIONS[0].value}
                  onChange={(e) =>
                    handleUpdateElement(selectedElement.id, { fontFamily: e.target.value })
                  }
                  className="px-2 py-1 rounded-[3px] bg-[#16181E] border border-[#3E4252] text-white"
                >
                  {OBS_FONT_OPTIONS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1 text-slate-300">
                  <span>Size</span>
                  <input
                    type="range"
                    min={12}
                    max={42}
                    value={selectedElement.fontSizePx || 22}
                    onChange={(e) =>
                      handleUpdateElement(selectedElement.id, { fontSizePx: Number(e.target.value) })
                    }
                    className="w-16 accent-sky-400"
                  />
                </label>
                <button
                  type="button"
                  aria-label="Toggle bold"
                  onClick={() =>
                    handleUpdateElement(selectedElement.id, {
                      fontWeight: selectedElement.fontWeight === 'bold' ? 'normal' : 'bold',
                    })
                  }
                  className={`p-1 rounded border ${
                    (selectedElement.fontWeight || 'bold') === 'bold'
                      ? 'bg-sky-600/30 border-sky-400 text-white'
                      : 'border-[#3E4252] text-slate-400'
                  }`}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Toggle italic"
                  onClick={() =>
                    handleUpdateElement(selectedElement.id, {
                      fontStyle: selectedElement.fontStyle === 'italic' ? 'normal' : 'italic',
                    })
                  }
                  className={`p-1 rounded border ${
                    selectedElement.fontStyle === 'italic'
                      ? 'bg-sky-600/30 border-sky-400 text-white'
                      : 'border-[#3E4252] text-slate-400'
                  }`}
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Image (Picture) Upload & Preset Selector */}
            {selectedElement.kind === 'image' && (
              <>
                <label className="px-2.5 py-1 rounded-[3px] bg-[#363945] hover:bg-[#454958] text-white cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3 h-3" />
                  <span>Upload Picture</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadPictureForElement(selectedElement.id, e)}
                    className="hidden"
                  />
                </label>
                <select
                  aria-label="Preset picture"
                  value={selectedElement.mediaUrl || ''}
                  onChange={(e) => handleUpdateElement(selectedElement.id, { mediaUrl: e.target.value })}
                  className="px-2 py-1 rounded-[3px] bg-[#16181E] border border-[#3E4252] text-white max-w-[150px]"
                >
                  {OBS_PRESET_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                  {!OBS_PRESET_IMAGES.some((p) => p.url === selectedElement.mediaUrl) && (
                    <option value={selectedElement.mediaUrl}>Custom Uploaded Image</option>
                  )}
                </select>
                <label className="flex items-center gap-1 text-slate-300">
                  <span>Opacity</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={selectedElement.opacity ?? 100}
                    onChange={(e) =>
                      handleUpdateElement(selectedElement.id, { opacity: Number(e.target.value) })
                    }
                    className="w-16 accent-sky-400"
                  />
                </label>
              </>
            )}

            {/* Video (Media Source) Upload & Loop Presets */}
            {selectedElement.kind === 'video' && (
              <>
                <label className="px-2.5 py-1 rounded-[3px] bg-[#363945] hover:bg-[#454958] text-white cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3 h-3" />
                  <span>Upload Video</span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => handleUploadVideoForElement(selectedElement.id, e)}
                    className="hidden"
                  />
                </label>
                <select
                  aria-label="Preset video"
                  value={selectedElement.mediaUrl || OBS_PRESET_VIDEOS[0].id}
                  onChange={(e) => handleUpdateElement(selectedElement.id, { mediaUrl: e.target.value })}
                  className="px-2 py-1 rounded-[3px] bg-[#16181E] border border-[#3E4252] text-white"
                >
                  {OBS_PRESET_VIDEOS.map((vid) => (
                    <option key={vid.id} value={vid.id}>
                      {vid.label}
                    </option>
                  ))}
                  {!OBS_PRESET_VIDEOS.some((v) => v.id === selectedElement.mediaUrl) && (
                    <option value={selectedElement.mediaUrl}>Custom Uploaded Video</option>
                  )}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateElement(selectedElement.id, {
                      videoLoop: !(selectedElement.videoLoop ?? true),
                    })
                  }
                  className={`px-2 py-1 rounded-[3px] border ${
                    selectedElement.videoLoop ?? true
                      ? 'bg-sky-600/25 border-sky-400 text-white'
                      : 'border-[#3E4252] text-slate-400'
                  }`}
                >
                  Loop {(selectedElement.videoLoop ?? true) ? 'On' : 'Off'}
                </button>
              </>
            )}

            {/* Display Capture (Show In-App Windows 11 Screen) */}
            {selectedElement.kind === 'screen' && (
              <>
                <button
                  type="button"
                  onClick={handleToggleShareScreen}
                  className={`px-2.5 py-1 rounded-[3px] font-medium flex items-center gap-1.5 ${
                    broadcast.screenCaptureActive
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#363945] hover:bg-[#454958] text-white'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  <span>{broadcast.screenCaptureActive ? 'Stop Share Screen' : 'Share Screen'}</span>
                </button>
                <span className="text-[10px] text-slate-400">
                  Shows only this Windows 11 screen live
                </span>
              </>
            )}

            {/* Webcam (Video Capture Device) */}
            {selectedElement.kind === 'webcam' && (
              <button
                type="button"
                onClick={handleToggleWebcamCapture}
                className={`px-2.5 py-1 rounded-[3px] font-medium flex items-center gap-1.5 ${
                  liveWebcamStream
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#363945] hover:bg-[#454958] text-white'
                }`}
              >
                <Camera className="w-3 h-3" />
                <span>{liveWebcamStream ? 'Stop Live Camera' : 'Start Real Webcam'}</span>
              </button>
            )}

            {/* Alert & Backdrop shared controls */}
            {selectedElement.kind === 'alert' && (
              <input
                type="text"
                value={selectedElement.text || ''}
                onChange={(e) => handleUpdateElement(selectedElement.id, { text: e.target.value })}
                placeholder="Alert message..."
                maxLength={80}
                className="w-44 px-2 py-1 rounded-[3px] bg-[#16181E] border border-[#3E4252] text-white"
              />
            )}

            {/* Color & Scale Controls */}
            <div className="flex items-center gap-1 ml-auto">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set color ${hex}`}
                  onClick={() => handleUpdateElement(selectedElement.id, { accentHex: hex })}
                  style={{ backgroundColor: hex }}
                  className={`w-3.5 h-3.5 rounded-full border ${
                    selectedElement.accentHex === hex ? 'border-white scale-110' : 'border-transparent'
                  }`}
                />
              ))}
              <label className="flex items-center gap-1 ml-2 text-slate-400">
                <span>W</span>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={selectedElement.widthPct}
                  onChange={(e) =>
                    handleUpdateElement(selectedElement.id, { widthPct: Number(e.target.value) })
                  }
                  className="w-12 accent-sky-400"
                />
              </label>
              <label className="flex items-center gap-1 text-slate-400">
                <span>H</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={selectedElement.heightPct}
                  onChange={(e) =>
                    handleUpdateElement(selectedElement.id, { heightPct: Number(e.target.value) })
                  }
                  className="w-12 accent-sky-400"
                />
              </label>
              <button
                type="button"
                aria-label="Close source editor"
                onClick={() => setSelectedElementId(null)}
                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Authentic OBS Studio Bottom 5-Dock Grid */}
      <div
        className={`flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 ${
          showAudioMixer ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
        } divide-y md:divide-y-0 md:divide-x divide-[#343746] overflow-y-auto xl:overflow-hidden`}
      >
        {/* Dock 1: Scenes */}
        <section className="flex flex-col min-h-[190px] bg-[#1E2028]">
          <div className="px-2.5 py-1.5 bg-[#272A34] border-b border-[#343746] flex items-center justify-between font-semibold text-[11px]">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              <span>Scenes</span>
            </span>
            <span className="text-[10px] font-normal text-slate-400">Hotkeys active</span>
          </div>

          {showAddSceneInput && (
            <form onSubmit={handleAddScene} className="p-1.5 border-b border-[#343746] flex gap-1 bg-[#181A20]">
              <input
                type="text"
                value={newSceneName}
                onChange={(e) => setNewSceneName(e.target.value)}
                placeholder="New scene name..."
                maxLength={40}
                autoFocus
                className="flex-1 min-w-0 px-2 py-1 rounded-[3px] bg-[#121318] border border-[#3E4252] text-[11px] text-white"
              />
              <button
                type="submit"
                aria-label="Add scene"
                className="px-2 py-1 rounded-[3px] bg-[#3B5998] hover:bg-[#496BB4] text-white text-[11px] font-medium shrink-0"
              >
                OK
              </button>
            </form>
          )}

          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {broadcast.scenes.map((scene) => {
              const active = scene.id === editScene.id;
              const isLiveScene = studioMode && scene.id === programScene.id;
              const isCapturing = capturingHotkeySceneId === scene.id;
              return (
                <div
                  key={scene.id}
                  className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-[3px] text-[11px] transition-colors ${
                    active
                      ? 'bg-[#3B5998] text-white'
                      : 'hover:bg-white/5 text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectScene(scene.id)}
                    className="flex-1 min-w-0 text-left font-medium truncate flex items-center gap-1.5"
                  >
                    {isLiveScene && (
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                    )}
                    <span className="truncate">{scene.name}</span>
                  </button>

                  <button
                    type="button"
                    title="Click then press a keyboard key to bind hotkey"
                    onClick={() => setCapturingHotkeySceneId(isCapturing ? null : scene.id)}
                    className={`px-1.5 py-0.5 rounded-[3px] text-[10px] font-mono border shrink-0 flex items-center gap-1 ${
                      isCapturing
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200 animate-pulse'
                        : 'bg-black/30 border-white/15 text-slate-200 hover:border-sky-400'
                    }`}
                  >
                    <Keyboard className="w-2.5 h-2.5" />
                    <span>{isCapturing ? 'Press key...' : scene.hotkey || 'Key'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Authentic OBS Bottom Mini-Toolbar */}
          <div className="shrink-0 h-7 px-2 bg-[#262933] border-t border-[#343746] flex items-center gap-1">
            <button
              type="button"
              aria-label="Open Add Scene"
              onClick={() => setShowAddSceneInput((v) => !v)}
              className="p-1 rounded hover:bg-white/10 text-slate-200"
              title="Add Scene"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Remove Active Scene"
              disabled={broadcast.scenes.length <= 1}
              onClick={() => handleDeleteScene(editScene.id)}
              className="p-1 rounded hover:bg-white/10 text-slate-200 disabled:opacity-35"
              title="Remove Scene"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Dock 2: Sources (Pictures, Screen, Webcam, Text Font, Video, Alerts) */}
        <section className="flex flex-col min-h-[190px] bg-[#1E2028] relative">
          <div className="px-2.5 py-1.5 bg-[#272A34] border-b border-[#343746] flex items-center justify-between font-semibold text-[11px]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Sources</span>
            </span>
            <span className="text-[10px] font-normal text-slate-400 tabular-nums">
              {editScene.elements.length} items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {editScene.elements.map((el) => {
              const selected = el.id === selectedElementId;
              return (
                <div
                  key={el.id}
                  onClick={() => setSelectedElementId(el.id)}
                  className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-[3px] text-[11px] cursor-pointer ${
                    selected ? 'bg-[#3B5998] text-white' : 'hover:bg-white/5 text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 flex-1">
                    {getSourceIcon(el.kind)}
                    <span className="truncate">{el.label}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={el.visible ? 'Hide source' : 'Show source'}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUpdateElement(el.id, { visible: !el.visible });
                    }}
                    className="p-1 rounded hover:bg-white/10 text-slate-200 shrink-0"
                  >
                    {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-45" />}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Popup Add Source Menu (Authentic OBS Source Picker) */}
          <AnimatePresence>
            {showAddSourceMenu && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-8 left-2 right-2 rounded-[5px] bg-[#262933] border border-[#454958] shadow-2xl p-1 z-40 max-h-56 overflow-y-auto"
              >
                <div className="px-2 py-1 text-[10px] font-semibold text-slate-400">
                  Add Source to {editScene.name}
                </div>
                {SOURCE_TYPES.map((st) => (
                  <button
                    key={st.kind}
                    type="button"
                    onClick={() => handleAddElement(st.kind)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-[3px] hover:bg-[#3B5998] text-left transition-colors"
                  >
                    {st.icon}
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-white truncate">{st.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{st.desc}</div>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Authentic OBS Sources Bottom Toolbar (+, -, Up, Down) */}
          <div className="shrink-0 h-7 px-2 bg-[#262933] border-t border-[#343746] flex items-center gap-1">
            <button
              type="button"
              aria-label="Add Source Menu"
              onClick={(e) => {
                e.stopPropagation();
                setShowAddSourceMenu((v) => !v);
              }}
              className="px-1.5 py-0.5 rounded hover:bg-white/10 text-slate-100 flex items-center gap-1 text-[11px]"
              title="Add Source"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
            <button
              type="button"
              aria-label="Remove Selected Source"
              disabled={!selectedElement}
              onClick={() => selectedElement && handleRemoveElement(selectedElement.id)}
              className="p-1 rounded hover:bg-white/10 text-slate-200 disabled:opacity-35"
              title="Remove Source"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Move Source Up"
              disabled={!selectedElement}
              onClick={() => selectedElement && handleMoveElement(selectedElement.id, -1)}
              className="p-1 rounded hover:bg-white/10 text-slate-200 disabled:opacity-35"
              title="Move Up"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Move Source Down"
              disabled={!selectedElement}
              onClick={() => selectedElement && handleMoveElement(selectedElement.id, 1)}
              className="p-1 rounded hover:bg-white/10 text-slate-200 disabled:opacity-35"
              title="Move Down"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Dock 3: Audio Mixer */}
        {showAudioMixer && (
          <section className="flex flex-col min-h-[190px] bg-[#1E2028]">
            <div className="px-2.5 py-1.5 bg-[#272A34] border-b border-[#343746] flex items-center justify-between font-semibold text-[11px]">
              <span>Audio Mixer</span>
              <span className="text-[10px] font-mono text-slate-400">Stereo</span>
            </div>

            <div className="p-2.5 space-y-4 flex-1 overflow-y-auto">
              {/* Desktop Audio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-200">Desktop Audio</span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {desktopMuted ? '-inf dB' : `${Math.round((desktopVol - 100) * 0.45)} dB`}
                  </span>
                </div>
                <div className="h-2 rounded-[2px] bg-[#111216] overflow-hidden border border-white/10 p-[1px]">
                  <motion.div
                    animate={{
                      width: desktopMuted
                        ? '0%'
                        : [`${Math.max(8, desktopVol * 0.68)}%`, `${Math.max(10, desktopVol * 0.88)}%`, `${Math.max(8, desktopVol * 0.72)}%`],
                    }}
                    transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-full rounded-[1px] bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={desktopMuted ? 'Unmute Desktop Audio' : 'Mute Desktop Audio'}
                    onClick={() => setDesktopMuted((m) => !m)}
                    className="p-1 rounded hover:bg-white/10"
                  >
                    {desktopMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={desktopMuted ? 0 : desktopVol}
                    onChange={(e) => {
                      setDesktopMuted(false);
                      setDesktopVol(Number(e.target.value));
                    }}
                    className="flex-1 accent-[#3B5998]"
                  />
                </div>
              </div>

              {/* Mic/Aux */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-200 flex items-center gap-1">
                    <Mic className="w-3 h-3 text-emerald-400" />
                    <span>Mic/Aux</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {micMuted ? '-inf dB' : `${Math.round((micVol - 100) * 0.45)} dB`}
                  </span>
                </div>
                <div className="h-2 rounded-[2px] bg-[#111216] overflow-hidden border border-white/10 p-[1px]">
                  <motion.div
                    animate={{
                      width: micMuted
                        ? '0%'
                        : [`${Math.max(6, micVol * 0.55)}%`, `${Math.max(8, micVol * 0.85)}%`, `${Math.max(6, micVol * 0.62)}%`],
                    }}
                    transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-full rounded-[1px] bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={micMuted ? 'Unmute Mic' : 'Mute Mic'}
                    onClick={() => setMicMuted((m) => !m)}
                    className="p-1 rounded hover:bg-white/10"
                  >
                    {micMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={micMuted ? 0 : micVol}
                    onChange={(e) => {
                      setMicMuted(false);
                      setMicVol(Number(e.target.value));
                    }}
                    className="flex-1 accent-[#3B5998]"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Dock 4: Scene Transitions */}
        <section className="flex flex-col min-h-[190px] bg-[#1E2028]">
          <div className="px-2.5 py-1.5 bg-[#272A34] border-b border-[#343746] flex items-center justify-between font-semibold text-[11px]">
            <span>Scene Transitions</span>
            <span className="font-mono text-[10px] text-sky-400 tabular-nums">
              {broadcast.transitionType === 'cut' ? '0 ms' : `${broadcast.transitionDurationMs} ms`}
            </span>
          </div>

          <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto">
            <select
              aria-label="Scene transition style"
              value={broadcast.transitionType}
              onChange={(e) =>
                commitBroadcast((prev) => ({
                  ...prev,
                  transitionType: e.target.value as ObsTransitionType,
                }))
              }
              className="w-full px-2.5 py-1.5 rounded-[4px] bg-[#2D303B] border border-[#3E4252] text-xs text-white focus:outline-none focus:border-sky-400"
            >
              {TRANSITION_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-1">
              {TRANSITION_OPTIONS.slice(0, 6).map((t) => {
                const active = broadcast.transitionType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      commitBroadcast((prev) => ({
                        ...prev,
                        transitionType: t.id,
                      }))
                    }
                    className={`px-1.5 py-1 rounded-[3px] text-[10px] font-medium border transition-colors ${
                      active
                        ? 'bg-[#3B5998] border-sky-400 text-white'
                        : 'bg-[#282B34] border-[#3A3D4B] text-slate-300 hover:bg-[#323642]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-400 text-[10px]">
                <span>Duration</span>
                <span className="tabular-nums">{broadcast.transitionDurationMs} ms</span>
              </div>
              <input
                type="range"
                min={150}
                max={1200}
                step={30}
                value={broadcast.transitionDurationMs}
                onChange={(e) =>
                  commitBroadcast((prev) => ({
                    ...prev,
                    transitionDurationMs: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#3B5998]"
              />
            </label>
          </div>
        </section>

        {/* Dock 5: OBS Studio Controls */}
        <section className="flex flex-col min-h-[190px] bg-[#1E2028]">
          <div className="px-2.5 py-1.5 bg-[#272A34] border-b border-[#343746] font-semibold text-[11px]">
            Controls
          </div>

          <div className="p-2 space-y-1.5 flex-1 flex flex-col justify-between">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handleClickStreamButton}
                className={`w-full py-1.5 px-2.5 rounded-[4px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                  broadcast.isLive
                    ? 'bg-red-600 hover:bg-red-500 border-red-400 text-white'
                    : 'bg-[#363945] hover:bg-[#434756] border-[#4A4E5E] text-white'
                }`}
              >
                {broadcast.isLive ? <Square className="w-3 h-3 fill-current" /> : <Radio className="w-3.5 h-3.5 text-rose-400" />}
                <span>{broadcast.isLive ? 'Stop Streaming' : 'Start Streaming'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleRecording}
                className={`w-full py-1.5 px-2.5 rounded-[4px] text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                  isRecording
                    ? 'bg-amber-600 hover:bg-amber-500 border-amber-400 text-white'
                    : 'bg-[#363945] hover:bg-[#434756] border-[#4A4E5E] text-white'
                }`}
              >
                {isRecording ? <Square className="w-3 h-3 fill-current" /> : <Disc className="w-3.5 h-3.5 text-rose-400" />}
                <span>{isRecording ? 'Stop Recording' : 'Start Recording'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleShareScreen}
                className={`w-full py-1.5 px-2.5 rounded-[4px] text-[11px] font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                  broadcast.screenCaptureActive
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                    : 'bg-[#2E313D] hover:bg-[#3A3E4C] border-[#424655] text-slate-100'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{broadcast.screenCaptureActive ? 'Stop Sharing Screen' : 'Share Screen'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStudioMode((s) => !s);
                  setPreviewSceneId(programScene.id);
                }}
                className={`w-full py-1.5 px-2.5 rounded-[4px] text-[11px] font-medium flex items-center justify-center gap-1.5 border transition-colors ${
                  studioMode
                    ? 'bg-[#3B5998] border-sky-400 text-white'
                    : 'bg-[#2E313D] hover:bg-[#3A3E4C] border-[#424655] text-slate-200'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>Studio Mode</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRecordingsModal(true)}
                className="w-full py-1.5 px-2.5 rounded-[4px] bg-[#2E313D] hover:bg-[#3A3E4C] border border-[#424655] text-[11px] font-medium flex items-center justify-between text-slate-200"
              >
                <span className="flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-sky-400" />
                  <span>Recordings</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                  {recordings.length}
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Authentic OBS Bottom Status Bar */}
      <footer className="shrink-0 h-6 px-3 bg-[#16181E] border-t border-[#343746] flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
        <div className="flex items-center gap-3">
          <span>{broadcast.isLive ? `LIVE: ${formatClockSeconds(liveSeconds)}` : 'LIVE: 00:00:00'}</span>
          <span>REC: {isRecording ? formatClockSeconds(recSeconds) : '00:00:00'}</span>
        </div>
        <div className="flex items-center gap-3">
          <span>{broadcast.scenes.length} Scenes</span>
          <span>1080p · 60 fps</span>
        </div>
      </footer>

      {/* Go Live Setup Modal (Name + Photo OR Emoji -> Live on [ST] Stream Loader) */}
      <AnimatePresence>
        {goLiveModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setGoLiveModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmGoLive}
              className="w-full max-w-md rounded-[8px] bg-[#22252E] border border-[#3E4252] p-5 shadow-2xl space-y-4 text-white"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-400" />
                  <h2 className="text-base font-semibold">Go Live to [ST] Stream Loader</h2>
                </div>
                <button
                  type="button"
                  aria-label="Close stream setup"
                  onClick={() => setGoLiveModalOpen(false)}
                  className="p-1 rounded hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-300">What is your name?</span>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Enter your streamer name"
                  maxLength={50}
                  autoFocus
                  className="w-full px-3 py-2 rounded-[5px] bg-[#15171D] border border-[#3E4252] text-sm text-white focus:outline-none focus:border-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-300">Stream title</span>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Live Windows 11 Stream"
                  maxLength={90}
                  className="w-full px-3 py-2 rounded-[5px] bg-[#15171D] border border-[#3E4252] text-xs text-white focus:outline-none focus:border-sky-400"
                />
              </label>

              {/* Choose Emoji OR Photo for Stream Avatar */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Channel Photo or Emoji</span>
                  <div className="flex items-center gap-1 p-0.5 rounded-[5px] bg-[#15171D] border border-[#3E4252]">
                    <button
                      type="button"
                      onClick={() => setDraftAvatarMode('emoji')}
                      className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium ${
                        draftAvatarMode === 'emoji' ? 'bg-[#3B5998] text-white' : 'text-slate-300'
                      }`}
                    >
                      Select Emoji
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftAvatarMode('photo')}
                      className={`px-2.5 py-1 rounded-[4px] text-[11px] font-medium ${
                        draftAvatarMode === 'photo' ? 'bg-[#3B5998] text-white' : 'text-slate-300'
                      }`}
                    >
                      Use Photo
                    </button>
                  </div>
                </div>

                {draftAvatarMode === 'emoji' ? (
                  <div className="grid grid-cols-6 gap-1.5 p-2 rounded-[6px] bg-[#15171D] border border-[#3E4252]">
                    {STREAM_EMOJI_OPTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setDraftEmoji(emoji)}
                        className={`h-10 rounded-[5px] text-xl flex items-center justify-center transition-transform ${
                          draftEmoji === emoji
                            ? 'bg-[#3B5998]/45 ring-2 ring-sky-400 scale-105'
                            : 'hover:bg-white/10'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-[6px] bg-[#15171D] border border-[#3E4252]">
                    {[
                      { id: 'current', label: 'Current', url: profile.avatarUrl },
                      ...AVATAR_PRESETS,
                    ].map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setDraftAvatarUrl(preset.url)}
                        className={`p-0.5 rounded-full border-2 ${
                          draftAvatarUrl === preset.url ? 'border-sky-400' : 'border-transparent opacity-75'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      </button>
                    ))}

                    <label className="px-3 py-2 rounded-[5px] bg-white/10 hover:bg-white/15 text-xs font-medium cursor-pointer flex items-center gap-1.5">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input type="file" accept="image/*" onChange={handleUploadStreamPhoto} className="hidden" />
                    </label>
                  </div>
                )}
              </div>

              {setupError && (
                <p role="alert" className="text-xs text-amber-300 font-medium">
                  {setupError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setGoLiveModalOpen(false)}
                  className="px-3.5 py-2 rounded-[5px] border border-white/15 text-xs hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[5px] bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Start Streaming</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Recordings Modal */}
      <AnimatePresence>
        {showRecordingsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowRecordingsModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[8px] bg-[#22252E] border border-[#3E4252] p-5 shadow-2xl space-y-4 text-white"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Video className="w-4 h-4 text-sky-400" />
                  <span>Saved OBS Recordings</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowRecordingsModal(false)}
                  className="p-1 rounded hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {recordings.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  No recordings yet. Click Start Recording, capture a moment, then Stop Recording.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {recordings.map((clip) => (
                    <div
                      key={clip.id}
                      className="p-3 rounded-[6px] bg-[#15171D] border border-[#3E4252] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{clip.title}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {formatClockSeconds(clip.durationSec)} · Scene: {clip.sceneName}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = recordings.filter((r) => r.id !== clip.id);
                          setRecordings(updated);
                          saveObsRecordings(updated);
                        }}
                        className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
