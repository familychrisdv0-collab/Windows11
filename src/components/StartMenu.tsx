import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  FileCode,
  FolderOpen,
  KeyRound,
  Lock,
  Palette,
  Power,
  RotateCw,
  Search,
  Settings,
  UserCog,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AVATAR_PRESETS } from '../data/storeApps';
import type { AccountSlot, AppId, StoreAppId, UserProfile } from '../types/os';
import {
  buildAllAppsSections,
  buildRecommendedItems,
  getStartApps,
  searchStartMenu,
  type RecommendedEntry,
} from '../utils/startMenuHelpers';
import { validatePinCode, validateProfileName } from '../utils/uvCodec';
import { getAppIcon } from './WinIcons';

interface StartMenuProps {
  open: boolean;
  profile: UserProfile;
  accounts: AccountSlot[];
  activeAccountId: string;
  installedApps: StoreAppId[];
  recentApps?: AppId[];
  firebaseUser: User | null;
  onClose: () => void;
  onLaunchApp: (appId: AppId, initialSection?: string) => void;
  onLockScreen: () => void;
  onSwitchAccount: (accountId: string) => void;
  onCreateAccount: (input: {
    firstName: string;
    lastName?: string;
    pinCode?: string;
    avatarUrl?: string;
  }) => string;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
}

const renderRecommendedIcon = (item: RecommendedEntry) => {
  if (item.appId === 'settings' && item.section === 'network') {
    return (
      <div className="w-8 h-8 rounded-[6px] bg-blue-500/15 text-[#0067C0] dark:text-[#60CDFF] flex items-center justify-center shrink-0">
        <Wifi className="w-4 h-4" />
      </div>
    );
  }
  if (item.appId === 'settings' && item.section === 'accounts') {
    return (
      <div className="w-8 h-8 rounded-[6px] bg-slate-500/15 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
        <UserCog className="w-4 h-4" />
      </div>
    );
  }
  if (item.appId === 'settings' && item.section === 'personalization') {
    return (
      <div className="w-8 h-8 rounded-[6px] bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
        <Palette className="w-4 h-4" />
      </div>
    );
  }
  if (item.appId === 'settings') {
    return (
      <div className="w-8 h-8 rounded-[6px] bg-slate-500/15 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
        <Settings className="w-4 h-4" />
      </div>
    );
  }
  if (item.appId === 'explorer' && item.title.includes('proxy.json')) {
    return (
      <div className="w-8 h-8 rounded-[6px] bg-sky-500/15 text-[#0067C0] dark:text-[#60CDFF] flex items-center justify-center shrink-0">
        <FileCode className="w-4 h-4" />
      </div>
    );
  }
  return <div className="shrink-0 flex items-center justify-center">{getAppIcon(item.appId, 'w-8 h-8')}</div>;
};

export const StartMenu: React.FC<StartMenuProps> = ({
  open,
  profile,
  accounts,
  activeAccountId,
  installedApps,
  recentApps = ['edge', 'notepad', 'calculator'],
  firebaseUser,
  onClose,
  onLaunchApp,
  onLockScreen,
  onSwitchAccount,
  onCreateAccount,
  onGoogleSignIn,
  onGoogleSignOut,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'home' | 'allApps'>('home');
  const [showAllRecommended, setShowAllRecommended] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [addingAccount, setAddingAccount] = useState(false);
  const [newFirst, setNewFirst] = useState('');
  const [newLast, setNewLast] = useState('');
  const [newPin, setNewPin] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      setViewMode('home');
      setShowAllRecommended(false);
      setAccountMenuOpen(false);
      setAddingAccount(false);
      setAddError(null);
      setPowerMenuOpen(false);
    }
  }, [open]);

  const pinnedApps = useMemo(() => getStartApps(installedApps), [installedApps]);
  const allAppsSections = useMemo(() => buildAllAppsSections(installedApps), [installedApps]);
  const recommendedItems = useMemo(
    () => buildRecommendedItems(installedApps, recentApps),
    [installedApps, recentApps],
  );
  const searchResults = useMemo(
    () => searchStartMenu(searchQuery, installedApps),
    [searchQuery, installedApps],
  );

  const isSearching = searchQuery.trim().length > 0;
  const visibleRecommended = showAllRecommended ? recommendedItems : recommendedItems.slice(0, 6);
  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || 'Guest';
  const otherAccounts = accounts.filter((a) => a.id !== activeAccountId);

  const bestMatchApp = searchResults.apps[0];
  const bestMatchTarget = !bestMatchApp ? searchResults.settingsAndFiles[0] : undefined;

  const launchAndReset = (appId: AppId, section?: string) => {
    onClose();
    onLaunchApp(appId, section);
  };

  const handleQuickCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProfileName(newFirst, newLast);
    if (!check.valid) {
      setAddError(check.error || 'Enter a valid first name.');
      return;
    }
    if (newPin.trim().length > 0) {
      const pinCheck = validatePinCode(newPin.trim());
      if (!pinCheck.valid) {
        setAddError(pinCheck.error || 'PIN must be 4–12 digits.');
        return;
      }
    }
    setAddError(null);
    const createdId = onCreateAccount({
      firstName: newFirst.trim(),
      lastName: newLast.trim(),
      pinCode: newPin.trim() || undefined,
      avatarUrl: AVATAR_PRESETS[(accounts.length % (AVATAR_PRESETS.length - 1)) + 1]?.url || AVATAR_PRESETS[0].url,
    });
    setNewFirst('');
    setNewLast('');
    setNewPin('');
    setAddingAccount(false);
    setAccountMenuOpen(false);
    onClose();
    onSwitchAccount(createdId);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Start menu"
          initial={{ opacity: 0, y: 72, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 64, scale: 0.97, transition: { duration: 0.15, ease: 'easeIn' } }}
          transition={{ type: 'spring', stiffness: 400, damping: 32, mass: 0.85 }}
          className="fixed bottom-14 left-1/2 -translate-x-1/2 w-[min(640px,calc(100vw-24px))] max-h-[calc(100vh-76px)] flex flex-col rounded-[10px] win11-mica-window shadow-[0_24px_64px_rgba(0,0,0,0.4)] z-[950] overflow-hidden text-slate-900 dark:text-slate-100"
        >
          {/* Windows 11 Top Search Pill */}
          <div className="px-7 pt-6 pb-4 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                aria-label="Search for apps, settings, and documents"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isSearching) {
                    if (bestMatchApp) {
                      launchAndReset(bestMatchApp.id);
                    } else if (bestMatchTarget) {
                      launchAndReset(bestMatchTarget.appId, bestMatchTarget.section);
                    }
                  }
                }}
                placeholder="Search for apps, settings, and documents"
                className="w-full pl-10 pr-9 py-2 rounded-full bg-white/95 dark:bg-[#2B2B2B] border border-slate-300/70 dark:border-white/10 border-b-2 focus:border-b-[#0067C0] dark:focus:border-b-[#60CDFF] text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none shadow-xs transition-colors"
              />
              {isSearching && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 w-6 h-6 rounded-full flex items-center justify-center text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 min-h-0 overflow-y-auto px-7 pb-5">
            {isSearching ? (
              /* Live Windows 11 Search View */
              <div className="space-y-4">
                {searchResults.apps.length === 0 && searchResults.settingsAndFiles.length === 0 ? (
                  <div className="py-10 text-center space-y-3">
                    <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      No results found for &ldquo;{searchQuery.trim()}&rdquo;
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Try searching for Notepad, Edge, Paint, Minesweeper, Classblox, or YT.
                    </p>
                    <button
                      type="button"
                      onClick={() => launchAndReset('store')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[5px] bg-[#0067C0] text-white text-xs font-medium hover:bg-[#005A9E] transition-colors"
                    >
                      <span>Open Microsoft Store</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Best Match */}
                    {(bestMatchApp || bestMatchTarget) && (
                      <div>
                        <h2 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                          Best match
                        </h2>
                        {bestMatchApp ? (
                          <button
                            type="button"
                            onClick={() => launchAndReset(bestMatchApp.id)}
                            className="w-full flex items-center justify-between gap-3 p-3 rounded-[8px] bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10 hover:bg-white dark:hover:bg-white/15 transition-colors text-left"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {getAppIcon(bestMatchApp.id, 'w-10 h-10')}
                              <div className="min-w-0">
                                <div className="text-sm font-semibold truncate">{bestMatchApp.label}</div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {bestMatchApp.category}
                                </div>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-[4px] bg-[#0067C0]/10 text-[#0067C0] dark:text-[#60CDFF] text-xs font-medium shrink-0">
                              Open
                            </span>
                          </button>
                        ) : bestMatchTarget ? (
                          <button
                            type="button"
                            onClick={() => launchAndReset(bestMatchTarget.appId, bestMatchTarget.section)}
                            className="w-full flex items-center justify-between gap-3 p-3 rounded-[8px] bg-white/80 dark:bg-white/10 border border-black/5 dark:border-white/10 hover:bg-white dark:hover:bg-white/15 transition-colors text-left"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {renderRecommendedIcon(bestMatchTarget)}
                              <div className="min-w-0">
                                <div className="text-sm font-semibold truncate">{bestMatchTarget.title}</div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {bestMatchTarget.subtitle}
                                </div>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-[4px] bg-[#0067C0]/10 text-[#0067C0] dark:text-[#60CDFF] text-xs font-medium shrink-0">
                              Open
                            </span>
                          </button>
                        ) : null}
                      </div>
                    )}

                    {/* Matching Apps */}
                    {searchResults.apps.length > 0 && (
                      <div>
                        <h2 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                          Apps
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                          {searchResults.apps.map((app) => (
                            <button
                              key={app.id}
                              type="button"
                              onClick={() => launchAndReset(app.id)}
                              className="flex items-center gap-3 p-2 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 transition-colors text-left"
                            >
                              {getAppIcon(app.id, 'w-7 h-7')}
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate">{app.label}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {app.category}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Matching Settings & Documents */}
                    {searchResults.settingsAndFiles.length > 0 && (
                      <div>
                        <h2 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                          Settings &amp; documents
                        </h2>
                        <div className="space-y-1">
                          {searchResults.settingsAndFiles.map((target) => (
                            <button
                              key={target.key}
                              type="button"
                              onClick={() => launchAndReset(target.appId, target.section)}
                              className="w-full flex items-center gap-3 p-2 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 transition-colors text-left"
                            >
                              {renderRecommendedIcon(target)}
                              <div className="min-w-0">
                                <div className="text-xs font-medium truncate">{target.title}</div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {target.subtitle}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : viewMode === 'allApps' ? (
              /* Windows 11 All Apps A-Z View */
              <motion.div
                key="all-apps-view"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                    All apps
                  </h2>
                  <button
                    type="button"
                    onClick={() => setViewMode('home')}
                    className="px-2.5 py-1 rounded-[5px] bg-white/80 dark:bg-white/10 border border-slate-200/70 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15 active:scale-95 flex items-center gap-1 transition-all"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    <span>Back</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {allAppsSections.recentlyAdded.length > 0 && (
                    <div>
                      <div className="px-2.5 py-1 text-[11px] font-semibold text-[#0067C0] dark:text-[#60CDFF]">
                        Recently added
                      </div>
                      <div className="space-y-0.5">
                        {allAppsSections.recentlyAdded.map((app) => (
                          <button
                            key={`recent-added-${app.id}`}
                            type="button"
                            onClick={() => launchAndReset(app.id)}
                            className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 transition-colors text-left"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {getAppIcon(app.id, 'w-6 h-6')}
                              <span className="text-xs font-medium truncate">{app.label}</span>
                            </div>
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#0067C0]/10 text-[#0067C0] dark:text-[#60CDFF]">
                              New
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {allAppsSections.alphabetical.map((group) => (
                    <div key={group.letter}>
                      <div className="px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {group.letter}
                      </div>
                      <div className="space-y-0.5">
                        {group.items.map((app) => (
                          <button
                            key={`alpha-${app.id}`}
                            type="button"
                            onClick={() => launchAndReset(app.id)}
                            className="w-full flex items-center gap-3 px-2.5 py-1.5 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 transition-colors text-left"
                          >
                            {getAppIcon(app.id, 'w-6 h-6')}
                            <span className="text-xs font-medium truncate">{app.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              /* Windows 11 Home View: Pinned + Recommended */
              <motion.div
                key="home-view"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-5"
              >
                {/* Pinned Grid */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                      Pinned
                    </h2>
                    <button
                      type="button"
                      onClick={() => setViewMode('allApps')}
                      className="px-2.5 py-1 rounded-[5px] bg-white/80 dark:bg-white/10 border border-slate-200/70 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15 active:scale-95 flex items-center gap-1 transition-all"
                    >
                      <span>All apps</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                    {pinnedApps.map((item, idx) => (
                      <motion.button
                        key={item.id}
                        type="button"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: Math.min(idx * 0.018, 0.16),
                          type: 'spring',
                          stiffness: 440,
                          damping: 26,
                        }}
                        whileHover={{ scale: 1.06, y: -2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => launchAndReset(item.id)}
                        className="relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-1.5 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 transition-colors text-center"
                      >
                        {getAppIcon(item.id, 'w-8 h-8')}
                        <span className="text-[11px] font-medium leading-tight text-slate-800 dark:text-slate-200 line-clamp-2">
                          {item.label}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Recommended Section */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                      Recommended
                    </h2>
                    {recommendedItems.length > 6 && (
                      <button
                        type="button"
                        onClick={() => setShowAllRecommended((v) => !v)}
                        className="px-2.5 py-1 rounded-[5px] bg-white/80 dark:bg-white/10 border border-slate-200/70 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/15 active:scale-95 flex items-center gap-1 transition-all"
                      >
                        {showAllRecommended ? (
                          <>
                            <ChevronLeft className="w-3 h-3" />
                            <span>Less</span>
                          </>
                        ) : (
                          <>
                            <span>More</span>
                            <ChevronRight className="w-3 h-3" />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {visibleRecommended.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => launchAndReset(item.appId, item.section)}
                        className="flex items-center gap-3 p-2 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 active:scale-[0.98] transition-all text-left"
                      >
                        {renderRecommendedIcon(item)}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium truncate text-slate-900 dark:text-slate-100">
                            {item.title}
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              item.badge === 'Recently added'
                                ? 'text-[#0067C0] dark:text-[#60CDFF] font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Account & Switch User Flyout */}
          <AnimatePresence>
            {accountMenuOpen && (
              <motion.div
                role="menu"
                aria-label="Account options and switch user"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute bottom-14 left-5 w-80 max-h-[420px] overflow-y-auto rounded-[8px] bg-white dark:bg-[#2B2B2B] border border-slate-200 dark:border-white/10 shadow-2xl p-3 space-y-2.5 z-20"
              >
                <div className="flex items-center gap-3 pb-2 border-b border-slate-200 dark:border-white/10">
                  <img
                    src={profile.avatarUrl}
                    alt={fullName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover bg-slate-200 dark:bg-slate-700 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{fullName}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {firebaseUser?.email || (fullName === 'Guest' ? 'Guest account' : 'Signed in')}
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-medium flex items-center gap-0.5">
                    <Check className="w-2.5 h-2.5" /> Active
                  </span>
                </div>

                {/* Switchable Accounts List */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Switch account
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingAccount((v) => !v);
                        setAddError(null);
                      }}
                      className="text-[11px] font-medium text-[#0067C0] dark:text-[#60CDFF] hover:underline flex items-center gap-1"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>{addingAccount ? 'Cancel' : 'Add account'}</span>
                    </button>
                  </div>

                  {otherAccounts.length > 0 && (
                    <div className="space-y-1">
                      {otherAccounts.map((acc) => {
                        const accName =
                          `${acc.profile.firstName} ${acc.profile.lastName}`.trim() || 'Guest';
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              onClose();
                              onSwitchAccount(acc.id);
                            }}
                            className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={acc.profile.avatarUrl}
                                alt={accName}
                                className="w-7 h-7 rounded-full object-cover shrink-0 bg-slate-200 dark:bg-slate-700"
                              />
                              <div className="min-w-0">
                                <div className="truncate font-semibold">{accName}</div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  {acc.pinEnabled ? 'Requires PIN' : '1-click switch'}
                                </div>
                              </div>
                            </div>
                            {acc.pinEnabled && (
                              <KeyRound className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {addingAccount && (
                    <form
                      onSubmit={handleQuickCreateAccount}
                      className="mt-1.5 p-2.5 rounded-[6px] bg-slate-50 dark:bg-black/25 border border-slate-200 dark:border-white/10 space-y-2"
                    >
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={newFirst}
                          onChange={(e) => setNewFirst(e.target.value)}
                          placeholder="First (e.g. Stephan)"
                          maxLength={60}
                          autoFocus
                          className="w-full px-2 py-1.5 rounded-[5px] bg-white dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs focus:outline-none focus:ring-1 focus:ring-[#0067C0]"
                        />
                        <input
                          type="text"
                          value={newLast}
                          onChange={(e) => setNewLast(e.target.value)}
                          placeholder="Last (optional)"
                          maxLength={60}
                          className="w-full px-2 py-1.5 rounded-[5px] bg-white dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs focus:outline-none focus:ring-1 focus:ring-[#0067C0]"
                        />
                      </div>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={12}
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="Optional PIN (4–12 digits)"
                        className="w-full px-2 py-1.5 rounded-[5px] bg-white dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs tracking-widest focus:outline-none focus:ring-1 focus:ring-[#0067C0]"
                      />
                      {addError && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 font-medium">
                          {addError}
                        </p>
                      )}
                      <button
                        type="submit"
                        className="w-full py-1.5 rounded-[5px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium"
                      >
                        Create &amp; switch
                      </button>
                    </form>
                  )}
                </div>

                <div className="pt-1 border-t border-slate-200 dark:border-white/10 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      launchAndReset('settings', 'accounts');
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                  >
                    <UserCog className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    <span>Manage accounts &amp; PIN</span>
                  </button>

                  {firebaseUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        void onGoogleSignOut();
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                    >
                      <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Sign out of Firebase Sync</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        void onGoogleSignIn();
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                    >
                      <Cloud className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
                      <span>Sign in with Google to save</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onClose();
                      onLockScreen();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                  >
                    <Lock className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    <span>Lock</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Power Menu Flyout */}
          <AnimatePresence>
            {powerMenuOpen && (
              <motion.div
                role="menu"
                aria-label="Power options"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="absolute bottom-14 right-5 w-44 rounded-[8px] bg-white dark:bg-[#2B2B2B] border border-slate-200 dark:border-white/10 shadow-2xl p-1.5 z-20"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPowerMenuOpen(false);
                    onClose();
                    onLockScreen();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Sleep / Lock</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors text-left"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Restart</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Start Menu Footer Bar: Active Account + Instant Bottom Account Switcher */}
          <div className="px-6 py-2.5 bg-black/[0.035] dark:bg-white/[0.035] border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
              <button
                type="button"
                aria-label={`Account menu for ${fullName}`}
                aria-expanded={accountMenuOpen}
                onClick={() => {
                  setAccountMenuOpen((v) => !v);
                  setPowerMenuOpen(false);
                }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] bg-white/60 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15 active:scale-95 transition-all shrink-0"
              >
                <img
                  src={profile.avatarUrl}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover bg-slate-200 dark:bg-slate-700 shrink-0"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {fullName}
                </span>
              </button>

              {/* Direct Bottom-Left Account Switch Pills (e.g. Stephan with PIN) */}
              {otherAccounts.slice(0, 3).map((acc) => {
                const accFirst = acc.profile.firstName.trim() || 'Guest';
                return (
                  <button
                    key={`footer-acc-${acc.id}`}
                    type="button"
                    title={`Switch directly to ${accFirst}${acc.pinEnabled ? ' (PIN required)' : ''}`}
                    onClick={() => {
                      onClose();
                      onSwitchAccount(acc.id);
                    }}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-[6px] hover:bg-white/75 dark:hover:bg-white/10 active:scale-95 transition-all text-slate-700 dark:text-slate-200 shrink-0"
                  >
                    <img
                      src={acc.profile.avatarUrl}
                      alt={accFirst}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover opacity-90 border border-black/10 dark:border-white/15 shrink-0"
                    />
                    <span className="text-[11px] font-medium whitespace-nowrap">{accFirst}</span>
                    {acc.pinEnabled && (
                      <KeyRound className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                aria-label="Add another account"
                title="Add account"
                onClick={() => {
                  setAccountMenuOpen(true);
                  setAddingAccount(true);
                  setPowerMenuOpen(false);
                }}
                className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-white/75 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Open File Explorer"
                title="File Explorer"
                onClick={() => launchAndReset('explorer', 'user')}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center hover:bg-white/75 dark:hover:bg-white/10 active:scale-90 transition-all text-slate-700 dark:text-slate-200"
              >
                <FolderOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Open Settings"
                title="Settings"
                onClick={() => launchAndReset('settings')}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center hover:bg-white/75 dark:hover:bg-white/10 active:scale-90 transition-all text-slate-700 dark:text-slate-200"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Power"
                aria-expanded={powerMenuOpen}
                onClick={() => {
                  setPowerMenuOpen((v) => !v);
                  setAccountMenuOpen(false);
                }}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center hover:bg-white/75 dark:hover:bg-white/10 active:scale-90 transition-all text-slate-700 dark:text-slate-200"
              >
                <Power className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
