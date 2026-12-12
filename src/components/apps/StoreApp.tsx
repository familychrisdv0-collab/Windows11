import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Download, Home, KeyRound, Layers, Library, Search, ShieldCheck, Star } from 'lucide-react';
import { STORE_APPS } from '../../data/storeApps';
import type { AppId, StoreAppId, StoreAppMeta } from '../../types/os';
import { getAppIcon } from '../WinIcons';

interface StoreAppProps {
  installedApps: StoreAppId[];
  onInstallApp: (appId: StoreAppId) => void;
  onLaunchApp: (appId: AppId) => void;
}

type StoreTab = 'home' | 'apps' | 'library';

export const StoreApp: React.FC<StoreAppProps> = ({
  installedApps,
  onInstallApp,
  onLaunchApp,
}) => {
  const [tab, setTab] = useState<StoreTab>('home');
  const [selectedApp, setSelectedApp] = useState<StoreAppMeta | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloading, setDownloading] = useState<Record<string, number>>({});
  const [pinPromptApp, setPinPromptApp] = useState<StoreAppMeta | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const categories = ['All', 'Streaming & Video', 'Games & Creative', 'Entertainment', 'Creativity', 'Utilities'];

  const filteredApps = STORE_APPS.filter((app) => {
    const matchesCat = categoryFilter === 'All' || app.category === categoryFilter;
    if (!matchesCat) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      app.name.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q) ||
      app.publisher.toLowerCase().includes(q)
    );
  });

  const startDownload = (app: StoreAppMeta) => {
    if (installedApps.includes(app.id) || downloading[app.id] !== undefined) return;
    setDownloading((prev) => ({ ...prev, [app.id]: 15 }));

    const steps = [38, 66, 89, 100];
    steps.forEach((pct, idx) => {
      setTimeout(() => {
        if (pct === 100) {
          onInstallApp(app.id);
          setDownloading((prev) => {
            const next = { ...prev };
            delete next[app.id];
            return next;
          });
        } else {
          setDownloading((prev) => ({ ...prev, [app.id]: pct }));
        }
      }, (idx + 1) * 240);
    });
  };

  const handleDownload = (app: StoreAppMeta) => {
    if (installedApps.includes(app.id) || downloading[app.id] !== undefined) return;
    if (app.requiresPin) {
      setPinPromptApp(app);
      setPinInput('');
      setPinError('');
      return;
    }
    startDownload(app);
  };

  const handleConfirmPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinPromptApp) return;
    if (pinInput.trim() !== pinPromptApp.requiresPin) {
      setPinError('Incorrect PIN. Please try again.');
      return;
    }
    const unlockedApp = pinPromptApp;
    setPinPromptApp(null);
    setPinInput('');
    setPinError('');
    startDownload(unlockedApp);
  };

  const renderActionButton = (app: StoreAppMeta, large = false) => {
    const isInstalled = installedApps.includes(app.id);
    const pct = downloading[app.id];

    if (pct !== undefined) {
      return (
        <div className={`${large ? 'w-44' : 'w-32'} space-y-1`}>
          <div className="text-[11px] font-medium text-[#0067C0] dark:text-[#60CDFF] tabular-nums">
            Downloading {pct}%
          </div>
          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.22 }}
              className="h-full bg-[#0067C0] dark:bg-[#60CDFF]"
            />
          </div>
        </div>
      );
    }

    if (isInstalled) {
      return (
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onLaunchApp(app.id);
          }}
          className={`${
            large ? 'px-6 py-2.5 text-sm' : 'px-4 py-1.5 text-xs'
          } rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white font-semibold transition-colors whitespace-nowrap shrink-0`}
        >
          Open
        </motion.button>
      );
    }

    return (
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDownload(app);
        }}
        className={`${
          large ? 'px-6 py-2.5 text-sm' : 'px-4 py-1.5 text-xs'
        } rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Get</span>
      </motion.button>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex bg-[#F7F9FC] dark:bg-[#1E1E1E] text-slate-900 dark:text-slate-100">
      {/* Store Left Rail */}
      <aside className="w-20 sm:w-24 shrink-0 border-r border-black/5 dark:border-white/5 py-3 px-2 flex flex-col items-center gap-2 bg-[#F0F4F9]/80 dark:bg-[#202020]">
        {[
          { id: 'home' as const, label: 'Home', icon: <Home className="w-5 h-5" /> },
          { id: 'apps' as const, label: 'Apps', icon: <Layers className="w-5 h-5" /> },
          { id: 'library' as const, label: 'Library', icon: <Library className="w-5 h-5" /> },
        ].map((item) => {
          const active = tab === item.id && !selectedApp;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedApp(null);
                setTab(item.id);
              }}
              className={`w-full py-2.5 rounded-[8px] flex flex-col items-center gap-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-white dark:bg-white/10 text-[#0067C0] dark:text-[#60CDFF] shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Storefront */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className="px-6 py-3 border-b border-black/5 dark:border-white/5 flex items-center justify-between gap-4 bg-white/70 dark:bg-[#232323]/80">
          <div className="flex items-center gap-2">
            {selectedApp && (
              <button
                type="button"
                aria-label="Back to Store"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="text-sm font-semibold">Microsoft Store</span>
          </div>

          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="Search Microsoft Store"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search apps (Classblox, YT, Paint, Clock...)"
              className="w-full pl-9 pr-3 py-1.5 rounded-full bg-white dark:bg-[#2D2D2D] border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
            />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {selectedApp ? (
            <motion.div
              key={selectedApp.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="max-w-3xl space-y-6"
            >
              <div className="relative rounded-[12px] overflow-hidden border border-black/5 dark:border-white/10">
                <img
                  src={selectedApp.bannerUrl}
                  alt={selectedApp.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-56 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent flex items-end p-6">
                  <div className="flex items-center justify-between gap-4 w-full">
                    <div className="flex items-center gap-4 text-white">
                      {getAppIcon(selectedApp.id, 'w-14 h-14 shrink-0')}
                      <div>
                        <h1 className="text-2xl font-bold">{selectedApp.name}</h1>
                        <div className="text-xs text-slate-200 flex items-center gap-2">
                          <span>{selectedApp.publisher}</span>
                          <span aria-hidden="true">·</span>
                          <span>{selectedApp.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Free</span>
                        </div>
                      </div>
                    </div>
                    {renderActionButton(selectedApp, true)}
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-[10px] bg-white dark:bg-[#282828] border border-black/5 dark:border-white/5 space-y-3">
                <h2 className="text-sm font-semibold">About this app</h2>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedApp.description}
                </p>
                <div className="pt-2 border-t border-black/5 dark:border-white/5 flex flex-wrap items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {selectedApp.rating}
                  </span>
                  <span>Package size: {selectedApp.sizeLabel}</span>
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Native Windows 11 App</span>
                  </span>
                </div>
              </div>
            </motion.div>
          ) : tab === 'library' ? (
            <motion.div
              key="library"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div>
                <h1 className="text-xl font-semibold">Library</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Apps you have downloaded to your Windows 11 desktop.
                </p>
              </div>

              {installedApps.length === 0 ? (
                <div className="p-8 rounded-[10px] bg-white dark:bg-[#282828] border border-black/5 dark:border-white/5 text-center space-y-3">
                  <p className="text-sm font-medium">No apps installed yet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Download Classblox, YT, Paint, Minesweeper, Clock, or Weather from the Store Home tab.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('home')}
                    className="px-4 py-2 rounded-[6px] bg-[#0067C0] text-white text-xs font-medium"
                  >
                    Browse Store Apps
                  </button>
                </div>
              ) : (
                <div className="rounded-[10px] bg-white dark:bg-[#282828] border border-black/5 dark:border-white/5 divide-y divide-black/5 dark:divide-white/5">
                  {STORE_APPS.filter((a) => installedApps.includes(a.id)).map((app) => (
                    <div key={app.id} className="p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {getAppIcon(app.id, 'w-10 h-10 shrink-0')}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{app.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Installed · {app.sizeLabel}</span>
                          </div>
                        </div>
                      </div>
                      {renderActionButton(app)}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`${tab}-${categoryFilter}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {tab === 'home' && (
                <div className="relative rounded-[12px] overflow-hidden border border-black/5 dark:border-white/10">
                  <img
                    src={STORE_APPS[0].bannerUrl}
                    alt="Classblox featured"
                    referrerPolicy="no-referrer"
                    className="w-full h-52 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-transparent flex items-center p-6 sm:p-8">
                    <div className="max-w-md space-y-3 text-white">
                      <div className="text-xs font-medium text-sky-300">
                        Featured Windows 11 Collection
                      </div>
                      <h1 className="text-2xl font-bold tracking-tight">
                        Classblox, YT, Paint &amp; Games
                      </h1>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        Download custom web apps and classic Windows utilities straight to your Start menu and desktop.
                      </p>
                      <div className="flex items-center gap-2.5 pt-1">
                        {renderActionButton(STORE_APPS[0])}
                        <button
                          type="button"
                          onClick={() => setSelectedApp(STORE_APPS[0])}
                          className="px-3.5 py-1.5 rounded-[6px] bg-white/15 hover:bg-white/25 text-white text-xs font-medium backdrop-blur transition-colors"
                        >
                          See details
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-semibold">Featured Apps</h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-[5px] text-xs font-medium transition-colors ${
                          categoryFilter === cat
                            ? 'bg-[#0067C0] text-white'
                            : 'bg-white dark:bg-[#2A2A2A] border border-black/5 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredApps.map((app, idx) => (
                    <motion.div
                      key={app.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.04, 0.2), duration: 0.22 }}
                      whileHover={{ y: -3 }}
                      className="rounded-[10px] overflow-hidden bg-white dark:bg-[#282828] border border-black/5 dark:border-white/10 flex flex-col justify-between transition-shadow hover:shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="text-left block w-full"
                      >
                        <img
                          src={app.bannerUrl}
                          alt={app.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-32 object-cover"
                        />
                        <div className="p-4 pb-2 flex items-start gap-3">
                          {getAppIcon(app.id, 'w-11 h-11 shrink-0')}
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{app.name}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {app.publisher} · {app.category}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                              {app.tagline}
                            </p>
                          </div>
                        </div>
                      </button>

                      <div className="px-4 py-3 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          ★ {app.rating} · {app.sizeLabel}
                        </span>
                        {renderActionButton(app)}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {pinPromptApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Enter PIN for ${pinPromptApp.name}`}
          className="fixed inset-0 z-[980] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleConfirmPin}
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-sm rounded-[12px] bg-white dark:bg-[#252525] border border-black/10 dark:border-white/15 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              {getAppIcon(pinPromptApp.id, 'w-10 h-10 shrink-0')}
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold">
                  <KeyRound className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
                  <span>PIN Required</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter the PIN to download {pinPromptApp.name}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                aria-label="App download PIN"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  if (pinError) setPinError('');
                }}
                placeholder="Enter PIN..."
                className="w-full px-3.5 py-2 rounded-[7px] bg-slate-50 dark:bg-[#1B1B1B] border border-slate-300 dark:border-white/15 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
              />
              {pinError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{pinError}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPinPromptApp(null);
                  setPinInput('');
                  setPinError('');
                }}
                className="px-4 py-1.5 rounded-[6px] text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[6px] text-xs font-semibold bg-[#0067C0] hover:bg-[#005BA6] text-white transition-colors"
              >
                Unlock &amp; Download
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </div>
  );
};
