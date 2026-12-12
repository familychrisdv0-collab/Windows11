import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { STORE_APPS } from '../../data/storeApps';
import type { UvProxyConfig } from '../../types/os';
import { buildProxiedUrl } from '../../utils/uvCodec';
import { getAppIcon } from '../WinIcons';

interface WebAppWindowProps {
  appId: 'classblox' | 'yt' | 'minecraft';
  proxyConfig: UvProxyConfig;
}

export const WebAppWindow: React.FC<WebAppWindowProps> = ({ appId, proxyConfig }) => {
  const appMeta = STORE_APPS.find((a) => a.id === appId) || STORE_APPS[0];
  const [reloadNonce, setReloadNonce] = useState(0);

  const targetUrl =
    appMeta.url ||
    (appId === 'classblox'
      ? 'https://classbloxc.netlify.app'
      : appId === 'minecraft'
        ? 'https://chris-minecraft.netlify.app'
        : 'https://www.youtube.com');

  const iframeSrc =
    appId === 'classblox' || appId === 'minecraft'
      ? targetUrl
      : proxyConfig.enabled
        ? buildProxiedUrl(targetUrl, proxyConfig)
        : targetUrl;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white dark:bg-[#141414]">
      {/* Native Windows 11 App Sub-Header (no URL bar and no open-in-browser option) */}
      <div className="h-8 shrink-0 px-3 bg-[#F6F8FB] dark:bg-[#1F1F1F] border-b border-black/5 dark:border-white/5 flex items-center justify-between gap-3 text-xs select-none">
        <div className="flex items-center gap-2 min-w-0">
          {getAppIcon(appMeta.id, 'w-4 h-4 shrink-0')}
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
            {appMeta.name}
          </span>
        </div>

        <button
          type="button"
          aria-label={`Reload ${appMeta.name}`}
          onClick={() => setReloadNonce((n) => n + 1)}
          className="p-1.5 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 active:scale-90 transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* App Viewport */}
      <div className="flex-1 min-h-0 relative bg-white dark:bg-[#121212]">
        <iframe
          key={`${appMeta.id}-${reloadNonce}-${proxyConfig.codec}-${proxyConfig.enabled}`}
          title={appMeta.name}
          src={iframeSrc}
          className="w-full h-full border-0"
          referrerPolicy="no-referrer"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
};
