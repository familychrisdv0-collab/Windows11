import React, { useEffect, useState } from 'react';
import {
  Film,
  MessageSquare,
  Radio,
  Send,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ObsBroadcastMeta, ObsRecordingClip, StreamChatMessage } from '../../types/obs';
import type { AppId, UserProfile } from '../../types/os';
import {
  OBS_STREAM_EVENT,
  loadObsBroadcast,
  loadObsRecordings,
  loadStreamChat,
  saveStreamChat,
} from '../../utils/obsBroadcastStore';
import { ObsStageCanvas } from './ObsStageCanvas';

interface StreamLoaderAppProps {
  profile: UserProfile;
  onLaunchObs: (appId?: AppId) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const StreamLoaderApp: React.FC<StreamLoaderAppProps> = ({ profile, onLaunchObs }) => {
  const [broadcast, setBroadcast] = useState<ObsBroadcastMeta>(() => loadObsBroadcast());
  const [recordings, setRecordings] = useState<ObsRecordingClip[]>(() => loadObsRecordings());
  const [chatMessages, setChatMessages] = useState<StreamChatMessage[]>(() => {
    const existing = loadStreamChat();
    if (existing.length > 0) return existing;
    return [
      {
        id: 'welcome-msg',
        author: 'StreamLoaderBot',
        text: 'Welcome to [ST] Stream Loader! Live scenes from OBS Studio appear here instantly.',
        createdAt: Date.now(),
      },
    ];
  });
  const [chatDraft, setChatDraft] = useState('');
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Sync live with OBS Studio updates
  useEffect(() => {
    const refresh = () => {
      setBroadcast(loadObsBroadcast());
      setRecordings(loadObsRecordings());
      const latestChat = loadStreamChat();
      if (latestChat.length > 0) setChatMessages(latestChat);
    };

    window.addEventListener(OBS_STREAM_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(OBS_STREAM_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  useEffect(() => {
    if (!broadcast.isLive || !broadcast.startedAt) {
      setElapsedSec(0);
      return;
    }
    const tick = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - (broadcast.startedAt || Date.now())) / 1000)));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [broadcast.isLive, broadcast.startedAt]);

  const activeScene =
    broadcast.scenes.find((s) => s.id === broadcast.activeSceneId) || broadcast.scenes[0];

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatDraft.trim();
    if (!text) return;
    const authorName = `${profile.firstName} ${profile.lastName}`.trim() || 'Guest';
    const next: StreamChatMessage[] = [
      ...chatMessages,
      {
        id: `msg-${Date.now()}`,
        author: authorName,
        text,
        createdAt: Date.now(),
        isStreamer: authorName === broadcast.streamerName,
      },
    ].slice(-40);
    setChatMessages(next);
    saveStreamChat(next);
    setChatDraft('');
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0F1015] text-slate-100">
      {/* Top Bar */}
      <header className="px-4 py-2.5 border-b border-white/10 bg-[#171921] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[6px] bg-rose-600 flex items-center justify-center text-white font-bold text-xs">
            ST
          </div>
          <span className="text-sm font-semibold text-white">[ST] Stream Loader</span>
          {broadcast.isLive && (
            <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold tracking-wide">
              LIVE
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onLaunchObs('obs')}
          className="px-3 py-1.5 rounded-[6px] bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Video className="w-3.5 h-3.5" />
          <span>Open OBS Studio</span>
        </button>
      </header>

      {!broadcast.isLive ? (
        /* OFFLINE / ONBOARDING VIEW WHEN USER HAS NOT STARTED STREAMING IN OBS YET */
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 flex flex-col items-center justify-center gap-6">
          <div className="max-w-xl w-full rounded-[12px] bg-[#181A22] border border-white/10 p-6 sm:p-7 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <Radio className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-white">No Live Stream Running Yet</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Start your broadcast in <strong className="text-sky-400">OBS Studio</strong> first so your
                live video plays right here on <strong className="text-white">[ST] Stream Loader</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs">
              <div className="p-3 rounded-[8px] bg-[#111319] border border-white/10 space-y-1">
                <div className="font-semibold text-sky-400">01. Set up Scenes</div>
                <div className="text-slate-400">
                  Add scenes, elements, transition animations &amp; hotkeys in OBS Studio.
                </div>
              </div>
              <div className="p-3 rounded-[8px] bg-[#111319] border border-white/10 space-y-1">
                <div className="font-semibold text-rose-400">02. Click Streaming</div>
                <div className="text-slate-400">
                  Enter your name and pick a photo or emoji avatar for your channel.
                </div>
              </div>
              <div className="p-3 rounded-[8px] bg-[#111319] border border-white/10 space-y-1">
                <div className="font-semibold text-emerald-400">03. Watch Live</div>
                <div className="text-slate-400">
                  Click Start Streaming and switch scenes live on [ST] Stream Loader!
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLaunchObs('obs')}
              className="px-6 py-2.5 rounded-[7px] bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-lg"
            >
              <Video className="w-4 h-4" />
              <span>Open OBS Studio &amp; Go Live</span>
            </button>
          </div>

          {recordings.length > 0 && (
            <div className="max-w-xl w-full space-y-2.5">
              <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-sky-400" />
                <span>Recent OBS Recordings ({recordings.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {recordings.slice(0, 4).map((clip) => (
                  <div
                    key={clip.id}
                    className="p-3 rounded-[8px] bg-[#181A22] border border-white/10 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">{clip.title}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {formatDuration(clip.durationSec)} · {clip.sceneName}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* LIVE BROADCAST PLAYER VIEW */
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Video Stage + Channel Info */}
          <div className="flex-1 min-w-0 flex flex-col p-4 gap-3 overflow-y-auto">
            <ObsStageCanvas
              scene={activeScene}
              transitionType={broadcast.transitionType}
              transitionDurationMs={broadcast.transitionDurationMs}
              streamerName={broadcast.streamerName}
              avatarMode={broadcast.avatarMode}
              avatarUrl={broadcast.avatarUrl}
              avatarEmoji={broadcast.avatarEmoji}
              isLive={true}
              isRecording={false}
              screenCaptureActive={broadcast.screenCaptureActive}
            />

            {/* Streamer Channel & Live Telemetry Row */}
            <div className="p-3.5 rounded-[10px] bg-[#181A22] border border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-rose-500 flex items-center justify-center overflow-hidden shrink-0">
                  {broadcast.avatarMode === 'emoji' ? (
                    <span className="text-2xl leading-none">{broadcast.avatarEmoji}</span>
                  ) : (
                    <img
                      src={broadcast.avatarUrl}
                      alt={broadcast.streamerName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-bold text-white truncate">
                    {broadcast.streamTitle}
                  </h1>
                  <div className="text-xs text-slate-300 flex items-center gap-2 truncate">
                    <span className="font-semibold text-rose-400">{broadcast.streamerName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Scene: {activeScene.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDuration(elapsedSec)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-1.5 rounded-[6px] bg-white/5 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 tabular-nums">
                  <Users className="w-3.5 h-3.5 text-rose-400" />
                  <span>{broadcast.viewerCount} watching</span>
                </span>
                <button
                  type="button"
                  aria-label={muted ? 'Unmute stream audio' : 'Mute stream audio'}
                  onClick={() => setMuted((v) => !v)}
                  className="p-2 rounded-[6px] bg-white/10 hover:bg-white/15 text-slate-200"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Live Stream Chat */}
          <aside className="w-full lg:w-72 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#15171F] flex flex-col min-h-[220px]">
            <div className="px-3.5 py-2.5 border-b border-white/10 text-xs font-semibold flex items-center gap-2 text-slate-200">
              <MessageSquare className="w-3.5 h-3.5 text-rose-400" />
              <span>Stream Chat</span>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
              {chatMessages.map((msg) => (
                <div key={msg.id} className="leading-relaxed">
                  <span
                    className={`font-semibold mr-1.5 ${
                      msg.isStreamer ? 'text-rose-400' : 'text-sky-400'
                    }`}
                  >
                    {msg.author}:
                  </span>
                  <span className="text-slate-200">{msg.text}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="p-2.5 border-t border-white/10 flex gap-1.5">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Send a chat message..."
                maxLength={140}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[5px] bg-[#0F1015] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="px-2.5 py-1.5 rounded-[5px] bg-rose-600 hover:bg-rose-500 text-white"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
};
