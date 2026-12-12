import React, { useState } from 'react';
import { FileCode, HardDrive, Monitor } from 'lucide-react';
import type { AppId, StoreAppId, UserProfile, UvProxyConfig } from '../../types/os';
import { FluentFolderIcon, UserFolderIcon, getAppIcon } from '../WinIcons';

interface FileExplorerAppProps {
  installedApps: StoreAppId[];
  proxyConfig: UvProxyConfig;
  profile: UserProfile;
  initialSection?: string;
  onLaunchApp: (appId: AppId) => void;
}

type FolderKey = 'user' | 'thispc' | 'desktop' | 'ultraviolet';

export const FileExplorerApp: React.FC<FileExplorerAppProps> = ({
  installedApps,
  proxyConfig,
  profile,
  initialSection,
  onLaunchApp,
}) => {
  const validInitial: FolderKey =
    initialSection === 'user' ||
    initialSection === 'thispc' ||
    initialSection === 'desktop' ||
    initialSection === 'ultraviolet'
      ? initialSection
      : 'thispc';

  const [folder, setFolder] = useState<FolderKey>(validInitial);
  const firstName = profile.firstName.trim() || 'Guest';

  const navItems: Array<{ id: FolderKey; label: string; icon: React.ReactNode }> = [
    { id: 'user', label: firstName, icon: <UserFolderIcon className="w-4 h-4 shrink-0" /> },
    { id: 'thispc', label: 'This PC', icon: <Monitor className="w-4 h-4 text-sky-600 shrink-0" /> },
    { id: 'desktop', label: 'Desktop', icon: <FluentFolderIcon className="w-4 h-4 shrink-0" /> },
    { id: 'ultraviolet', label: 'Ultraviolet', icon: <FluentFolderIcon className="w-4 h-4 shrink-0" /> },
  ];

  const breadcrumb =
    folder === 'user'
      ? `C:\\Users\\${firstName}`
      : folder === 'thispc'
        ? 'This PC'
        : folder === 'desktop'
          ? `This PC > Desktop`
          : 'This PC > Documents > Ultraviolet';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F7F9FC] dark:bg-[#191919] text-slate-900 dark:text-slate-100">
      {/* Address Bar */}
      <div className="h-10 px-3 bg-[#F3F3F3] dark:bg-[#202020] border-b border-black/5 dark:border-white/5 flex items-center gap-2">
        <div className="flex-1 px-3 py-1 rounded-[5px] bg-white dark:bg-[#2B2B2B] border border-black/10 dark:border-white/10 text-xs text-slate-700 dark:text-slate-200 truncate">
          {breadcrumb}
        </div>
      </div>

      <div className="flex-1 min-h-0 flex">
        <aside className="w-48 shrink-0 border-r border-black/5 dark:border-white/5 p-2 space-y-1 bg-[#F3F3F3] dark:bg-[#202020]">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFolder(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[5px] text-xs font-medium text-left transition-colors ${
                folder === item.id
                  ? 'bg-white dark:bg-white/10 shadow-2xs'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </aside>

        <div className="flex-1 min-w-0 p-5 overflow-y-auto space-y-4">
          {folder === 'user' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Desktop', target: 'desktop' as const },
                { label: 'Ultraviolet', target: 'ultraviolet' as const },
              ].map((dir) => (
                <button
                  key={dir.label}
                  type="button"
                  onClick={() => setFolder(dir.target)}
                  className="p-3 rounded-[6px] bg-white dark:bg-[#252525] border border-black/5 dark:border-white/10 hover:border-[#0067C0] flex flex-col items-center gap-2 text-xs font-medium"
                >
                  <FluentFolderIcon className="w-10 h-10" />
                  <span>{dir.label}</span>
                </button>
              ))}
            </div>
          )}

          {folder === 'ultraviolet' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-[6px] bg-white dark:bg-[#252525] border border-black/5 dark:border-white/10">
                <FileCode className="w-6 h-6 text-[#0067C0] dark:text-[#60CDFF] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold">proxy.json</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Ultraviolet Edge configuration · Codec: {proxyConfig.codec.toUpperCase()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchApp('edge')}
                  className="px-3 py-1.5 rounded-[5px] bg-[#0067C0] text-white text-xs font-medium"
                >
                  Open in Edge
                </button>
              </div>
              <pre className="p-4 rounded-[6px] bg-[#0F172A] text-slate-100 font-mono text-xs overflow-x-auto">
                {JSON.stringify(proxyConfig, null, 2)}
              </pre>
            </div>
          )}

          {folder === 'desktop' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(
                ['edge', 'store', 'settings', 'calculator', 'notepad', 'terminal', 'camera', ...installedApps] as AppId[]
              ).map((appId) => (
                <button
                  key={appId}
                  type="button"
                  onClick={() => onLaunchApp(appId)}
                  className="p-3 rounded-[6px] bg-white dark:bg-[#252525] border border-black/5 dark:border-white/10 hover:border-[#0067C0] flex items-center gap-2.5 text-left text-xs font-medium capitalize"
                >
                  {getAppIcon(appId, 'w-6 h-6 shrink-0')}
                  <span>{appId}</span>
                </button>
              ))}
            </div>
          )}

          {folder === 'thispc' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setFolder('desktop')}
                  className="p-3 rounded-[6px] bg-white dark:bg-[#252525] border border-black/5 dark:border-white/10 hover:border-[#0067C0] flex items-center gap-2.5 text-xs font-medium"
                >
                  <FluentFolderIcon className="w-7 h-7 shrink-0" />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFolder('ultraviolet')}
                  className="p-3 rounded-[6px] bg-white dark:bg-[#252525] border border-black/5 dark:border-white/10 hover:border-[#0067C0] flex items-center gap-2.5 text-xs font-medium"
                >
                  <FluentFolderIcon className="w-7 h-7 shrink-0" />
                  <span>Ultraviolet</span>
                </button>
              </div>

              <div className="p-4 rounded-[6px] bg-white dark:bg-[#252525] border border-black/5 dark:border-white/10 flex items-center gap-3">
                <HardDrive className="w-7 h-7 text-slate-600 dark:text-slate-300 shrink-0" />
                <div className="flex-1 space-y-1">
                  <div className="text-xs font-semibold">Windows (C:)</div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden max-w-sm">
                    <div className="h-full w-1/3 bg-[#0067C0]" />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    168 GB free of 256 GB
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
