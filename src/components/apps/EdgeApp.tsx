import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Code2,
  Globe,
  Home,
  Plus,
  RotateCw,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import type { EdgeBookmark, UvProxyConfig } from '../../types/os';
import {
  buildProxiedUrl,
  DEFAULT_UV_PROXY_CONFIG,
  encodeUvUrl,
  normalizeAddressInput,
  validateProxyJson,
} from '../../utils/uvCodec';

interface EdgeAppProps {
  proxyConfig: UvProxyConfig;
  bookmarks: EdgeBookmark[];
  initialUrl?: string;
  onSaveProxyConfig: (config: UvProxyConfig) => void;
  onAddBookmark: (title: string, url: string) => void;
  onRemoveBookmark: (id: string) => void;
}

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
}

function getTitleFromUrl(url: string): string {
  if (url === 'about:newtab') return 'New Tab';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 24);
  }
}

export const EdgeApp: React.FC<EdgeAppProps> = ({
  proxyConfig,
  bookmarks,
  initialUrl,
  onSaveProxyConfig,
  onAddBookmark,
  onRemoveBookmark,
}) => {
  const startUrl = initialUrl || 'about:newtab';
  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: 'tab-1',
      title: getTitleFromUrl(startUrl),
      url: startUrl,
      history: [startUrl],
      historyIndex: 0,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const [addressInput, setAddressInput] = useState(
    activeTab.url === 'about:newtab' ? '' : activeTab.url,
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [proxyDrawerOpen, setProxyDrawerOpen] = useState(false);
  const [proxyJsonText, setProxyJsonText] = useState(() => JSON.stringify(proxyConfig, null, 2));
  const [proxyError, setProxyError] = useState<string | null>(null);
  const [proxySaved, setProxySaved] = useState(false);

  const selectTab = (tab: BrowserTab) => {
    setActiveTabId(tab.id);
    setAddressInput(tab.url === 'about:newtab' ? '' : tab.url);
  };

  const navigateTab = (rawInput: string) => {
    const resolved = normalizeAddressInput(rawInput, proxyConfig.searchEngine);
    setAddressInput(resolved === 'about:newtab' ? '' : resolved);
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTab.id) return tab;
        const sliced = tab.history.slice(0, tab.historyIndex + 1);
        const nextHistory = [...sliced, resolved];
        return {
          ...tab,
          url: resolved,
          title: getTitleFromUrl(resolved),
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
        };
      }),
    );
  };

  const handleBack = () => {
    if (activeTab.historyIndex <= 0) return;
    const nextIndex = activeTab.historyIndex - 1;
    const targetUrl = activeTab.history[nextIndex];
    setAddressInput(targetUrl === 'about:newtab' ? '' : targetUrl);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: targetUrl, title: getTitleFromUrl(targetUrl), historyIndex: nextIndex }
          : t,
      ),
    );
  };

  const handleForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIndex = activeTab.historyIndex + 1;
    const targetUrl = activeTab.history[nextIndex];
    setAddressInput(targetUrl === 'about:newtab' ? '' : targetUrl);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: targetUrl, title: getTitleFromUrl(targetUrl), historyIndex: nextIndex }
          : t,
      ),
    );
  };

  const handleNewTab = () => {
    const id = `tab-${Date.now()}`;
    const newTab: BrowserTab = {
      id,
      title: 'New Tab',
      url: 'about:newtab',
      history: ['about:newtab'],
      historyIndex: 0,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(id);
    setAddressInput('');
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length === 1) {
      navigateTab('about:newtab');
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      const next = remaining[remaining.length - 1];
      setActiveTabId(next.id);
      setAddressInput(next.url === 'about:newtab' ? '' : next.url);
    }
  };

  const handleSaveProxyJson = () => {
    const result = validateProxyJson(proxyJsonText);
    if (!result.valid || !result.config) {
      setProxyError(result.error || 'Invalid proxy.json');
      return;
    }
    setProxyError(null);
    onSaveProxyConfig(result.config);
    setProxySaved(true);
    setTimeout(() => setProxySaved(false), 2000);
  };

  const handleQuickCodecSwitch = (codec: 'xor' | 'plain' | 'base64') => {
    const next = { ...proxyConfig, codec };
    setProxyJsonText(JSON.stringify(next, null, 2));
    setProxyError(null);
    onSaveProxyConfig(next);
  };

  const isBookmarked = bookmarks.some((b) => b.url === activeTab.url);

  const iframeSrc = useMemo(() => {
    if (activeTab.url === 'about:newtab') return '';
    return proxyConfig.enabled ? buildProxiedUrl(activeTab.url, proxyConfig) : activeTab.url;
  }, [activeTab.url, proxyConfig]);

  const encodedPreview = useMemo(() => {
    const sample = activeTab.url === 'about:newtab' ? 'https://www.youtube.com' : activeTab.url;
    return `${proxyConfig.prefix}${proxyConfig.codec}/${encodeUvUrl(sample, proxyConfig.codec)}`;
  }, [activeTab.url, proxyConfig]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F7F9FC] dark:bg-[#202020] text-slate-900 dark:text-slate-100">
      {/* Edge Tab Strip */}
      <div className="h-9 px-2 pt-1 bg-[#E8EEF5] dark:bg-[#1B1B1B] flex items-center gap-1 overflow-x-auto border-b border-black/5 dark:border-white/5">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              className={`group flex items-center gap-2 px-3 h-8 rounded-t-[8px] max-w-[200px] min-w-[120px] text-xs transition-colors ${
                isActive
                  ? 'bg-white dark:bg-[#2B2B2B] text-slate-900 dark:text-white font-medium shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-white/5'
              }`}
            >
              <button
                type="button"
                onClick={() => selectTab(tab)}
                className="flex items-center gap-2 min-w-0 flex-1 text-left"
              >
                <Globe className="w-3.5 h-3.5 text-[#0067C0] dark:text-[#60CDFF] shrink-0" />
                <span className="truncate">{tab.title}</span>
              </button>
              <button
                type="button"
                aria-label={`Close ${tab.title} tab`}
                onClick={() => handleCloseTab(tab.id)}
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100 shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          aria-label="New tab"
          onClick={handleNewTab}
          className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation & Omnibox Bar */}
      <div className="px-3 py-2 bg-white dark:bg-[#2B2B2B] border-b border-black/5 dark:border-white/5 flex items-center gap-2">
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            aria-label="Back"
            disabled={activeTab.historyIndex <= 0}
            onClick={handleBack}
            className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Forward"
            disabled={activeTab.historyIndex >= activeTab.history.length - 1}
            onClick={handleForward}
            className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Reload page"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Edge Home"
            onClick={() => navigateTab('about:newtab')}
            className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTab(addressInput);
          }}
          className="flex-1 min-w-0 relative flex items-center"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            aria-label="Edge address bar"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Search or enter web address (routed via Ultraviolet proxy.json)"
            className="w-full pl-9 pr-9 py-1.5 rounded-full bg-[#F1F5F9] dark:bg-[#1F1F1F] border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
          />
          {activeTab.url !== 'about:newtab' && (
            <button
              type="button"
              aria-label="Bookmark this page"
              onClick={() => {
                if (!isBookmarked) {
                  onAddBookmark(activeTab.title, activeTab.url);
                }
              }}
              className="absolute right-2.5 p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  isBookmarked ? 'text-[#0067C0] fill-[#0067C0]' : 'text-slate-400'
                }`}
              />
            </button>
          )}
        </form>

        <button
          type="button"
          aria-label="Ultraviolet proxy.json settings"
          aria-expanded={proxyDrawerOpen}
          onClick={() => {
            setProxyJsonText(JSON.stringify(proxyConfig, null, 2));
            setProxyDrawerOpen((v) => !v);
          }}
          className={`px-3 py-1.5 rounded-[6px] text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            proxyDrawerOpen
              ? 'bg-[#0067C0] text-white'
              : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>proxy.json ({proxyConfig.codec.toUpperCase()})</span>
        </button>
      </div>

      {/* Bookmarks Bar */}
      <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#242424] border-b border-black/5 dark:border-white/5 flex items-center gap-2 overflow-x-auto">
        {bookmarks.map((bm) => (
          <div
            key={bm.id}
            className="flex items-center gap-1 px-2 py-1 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-[11px] shrink-0"
          >
            <button
              type="button"
              onClick={() => navigateTab(bm.url)}
              className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200"
            >
              <Globe className="w-3 h-3 text-[#0067C0] dark:text-[#60CDFF]" />
              <span>{bm.title}</span>
            </button>
            <button
              type="button"
              aria-label={`Remove bookmark ${bm.title}`}
              onClick={() => onRemoveBookmark(bm.id)}
              className="text-slate-400 hover:text-red-500 ml-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Main Content + Optional Ultraviolet proxy.json Inspector */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          {activeTab.url === 'about:newtab' ? (
            <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center p-6 sm:p-10 bg-gradient-to-b from-[#F4F8FD] to-[#E9F1FA] dark:from-[#1B1F27] dark:to-[#14171D]">
              <div className="w-full max-w-xl space-y-6 text-center">
                <div className="space-y-1.5">
                  <h1 className="text-2xl font-bold tracking-tight">Microsoft Edge</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ultraviolet proxy.json tunnel {proxyConfig.enabled ? 'active' : 'paused'} ·
                    Codec: {proxyConfig.codec.toUpperCase()} · Saved to Firebase
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    navigateTab(addressInput);
                  }}
                  className="relative flex items-center"
                >
                  <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none" />
                  <input
                    type="text"
                    aria-label="New tab search or URL"
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    placeholder="Enter any URL or search query..."
                    className="w-full pl-11 pr-24 py-3 rounded-full bg-white dark:bg-[#262A34] border border-slate-200 dark:border-white/10 shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 px-4 py-1.5 rounded-full bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium transition-colors"
                  >
                    Go
                  </button>
                </form>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-left">
                  {bookmarks.slice(0, 6).map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => navigateTab(bm.url)}
                      className="p-3.5 rounded-[10px] bg-white/85 dark:bg-[#262A34]/90 border border-black/5 dark:border-white/10 hover:bg-white dark:hover:bg-[#2F3542] transition-colors space-y-1"
                    >
                      <div className="text-xs font-semibold truncate">{bm.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {bm.url}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <iframe
              key={`${activeTab.id}-${activeTab.url}-${reloadNonce}-${proxyConfig.codec}-${proxyConfig.enabled}`}
              title={`Edge - ${activeTab.title}`}
              src={iframeSrc}
              className="w-full h-full border-0 bg-white"
              referrerPolicy="no-referrer"
            />
          )}
        </div>

        {/* Ultraviolet proxy.json Drawer */}
        {proxyDrawerOpen && (
          <aside
            aria-label="Ultraviolet proxy.json configuration"
            className="w-80 sm:w-96 shrink-0 border-l border-black/10 dark:border-white/10 bg-white dark:bg-[#242424] p-4 flex flex-col gap-3.5 overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
                <h2 className="text-sm font-semibold">Ultraviolet proxy.json</h2>
              </div>
              <button
                type="button"
                aria-label="Close proxy.json panel"
                onClick={() => setProxyDrawerOpen(false)}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-[8px] bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10">
              <span className="text-xs font-medium">Proxy Tunnel</span>
              <button
                type="button"
                role="switch"
                aria-checked={proxyConfig.enabled}
                onClick={() => {
                  const next = { ...proxyConfig, enabled: !proxyConfig.enabled };
                  setProxyJsonText(JSON.stringify(next, null, 2));
                  onSaveProxyConfig(next);
                }}
                className={`px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors ${
                  proxyConfig.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                {proxyConfig.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Ultraviolet URL Codec
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[8px] bg-slate-100 dark:bg-black/25">
                {(['xor', 'base64', 'plain'] as const).map((codec) => (
                  <button
                    key={codec}
                    type="button"
                    onClick={() => handleQuickCodecSwitch(codec)}
                    className={`py-1.5 rounded-[6px] text-xs font-medium transition-colors ${
                      proxyConfig.codec === codec
                        ? 'bg-white dark:bg-[#323232] text-[#0067C0] dark:text-[#60CDFF] shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {codec.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Encoded Proxy Route Preview
              </span>
              <div className="p-2 rounded-[6px] bg-slate-100 dark:bg-black/30 font-mono text-[11px] break-all text-slate-700 dark:text-slate-300">
                {encodedPreview}
              </div>
            </div>

            <label className="flex-1 flex flex-col gap-1.5 min-h-[140px]">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                proxy.json Source
              </span>
              <textarea
                aria-label="proxy.json editor"
                value={proxyJsonText}
                onChange={(e) => setProxyJsonText(e.target.value)}
                spellCheck={false}
                className="flex-1 min-h-[140px] p-2.5 rounded-[8px] bg-[#0F172A] text-slate-100 font-mono text-[11px] leading-relaxed border border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
              />
            </label>

            {proxyError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
                {proxyError}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 pb-1">
              <button
                type="button"
                onClick={() => {
                  setProxyJsonText(JSON.stringify(DEFAULT_UV_PROXY_CONFIG, null, 2));
                  setProxyError(null);
                  onSaveProxyConfig({ ...DEFAULT_UV_PROXY_CONFIG });
                }}
                className="px-3 py-1.5 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleSaveProxyJson}
                className="px-4 py-1.5 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                {proxySaved && <Check className="w-3.5 h-3.5" />}
                <span>Save proxy.json</span>
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
