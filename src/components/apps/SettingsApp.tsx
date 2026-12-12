import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AppWindow,
  Camera,
  Check,
  ChevronRight,
  Cloud,
  ImagePlus,
  KeyRound,
  Laptop,
  Link2,
  Lock,
  Monitor,
  Palette,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Type,
  User as UserIcon,
  UserPlus,
  Wifi,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  AVATAR_PRESETS,
  STORE_APPS,
  WALLPAPERS,
  WIFI_NETWORKS,
  WIN_FONTS,
  resolveWallpaperUrl,
} from '../../data/storeApps';
import type {
  AppId,
  DesktopState,
  StoreAppId,
  ThemeMode,
  UserProfile,
  WallpaperId,
  WinFontId,
} from '../../types/os';
import { validatePinCode, validateProfileName } from '../../utils/uvCodec';
import { getAppIcon } from '../WinIcons';

export type SettingsSection = 'system' | 'network' | 'personalization' | 'apps' | 'accounts';

interface SettingsAppProps {
  state: DesktopState;
  initialSection?: string;
  firebaseUser: User | null;
  syncStatus: 'idle' | 'saving' | 'saved' | 'error';
  onUpdateProfile: (profile: UserProfile) => void;
  onUpdatePin: (enabled: boolean, pin: string) => void;
  onUpdateTheme: (theme: ThemeMode, wallpaper?: WallpaperId, customWallpaperUrl?: string) => void;
  onUpdateFont: (fontFamily: WinFontId) => void;
  onSwitchAccount: (accountId: string) => void;
  onCreateAccount: (input: {
    firstName: string;
    lastName?: string;
    pinCode?: string;
    avatarUrl?: string;
  }) => string;
  onRemoveAccount: (accountId: string) => void;
  onUninstallApp: (appId: StoreAppId) => void;
  onLaunchApp: (appId: AppId) => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
}

const NAV_ITEMS: Array<{ id: SettingsSection; label: string; icon: React.ReactNode }> = [
  { id: 'system', label: 'System', icon: <Laptop className="w-4 h-4 text-sky-600 dark:text-sky-400" /> },
  { id: 'network', label: 'Network & internet', icon: <Wifi className="w-4 h-4 text-blue-600 dark:text-blue-400" /> },
  { id: 'personalization', label: 'Personalization', icon: <Palette className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> },
  { id: 'apps', label: 'Apps', icon: <AppWindow className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> },
  { id: 'accounts', label: 'Accounts', icon: <UserIcon className="w-4 h-4 text-blue-700 dark:text-sky-400" /> },
];

export const SettingsApp: React.FC<SettingsAppProps> = ({
  state,
  initialSection,
  firebaseUser,
  syncStatus,
  onUpdateProfile,
  onUpdatePin,
  onUpdateTheme,
  onUpdateFont,
  onSwitchAccount,
  onCreateAccount,
  onRemoveAccount,
  onUninstallApp,
  onLaunchApp,
  onGoogleSignIn,
  onGoogleSignOut,
}) => {
  const validInitial = NAV_ITEMS.some((n) => n.id === initialSection)
    ? (initialSection as SettingsSection)
    : 'system';

  const [section, setSection] = useState<SettingsSection>(validInitial);
  const [firstName, setFirstName] = useState(state.profile.firstName);
  const [lastName, setLastName] = useState(state.profile.lastName);
  const [avatarUrl, setAvatarUrl] = useState(state.profile.avatarUrl);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Add account state
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newAccFirst, setNewAccFirst] = useState('');
  const [newAccLast, setNewAccLast] = useState('');
  const [newAccPin, setNewAccPin] = useState('');
  const [newAccError, setNewAccError] = useState<string | null>(null);

  // Custom wallpaper URL input
  const [customBgInput, setCustomBgInput] = useState(
    state.customWallpaperUrl && !state.customWallpaperUrl.startsWith('data:')
      ? state.customWallpaperUrl
      : '',
  );
  const [bgError, setBgError] = useState<string | null>(null);

  React.useEffect(() => {
    setFirstName(state.profile.firstName);
    setLastName(state.profile.lastName);
    setAvatarUrl(state.profile.avatarUrl);
    setPinDraft(state.pinCode || '');
  }, [state.activeAccountId, state.profile.firstName, state.profile.lastName, state.profile.avatarUrl, state.pinCode]);

  // PIN sign-in options state
  const [pinDraft, setPinDraft] = useState(state.pinCode || '');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSavedToast, setPinSavedToast] = useState(false);

  // Wi-Fi policy state
  const [wifiExpanded, setWifiExpanded] = useState(true);
  const [wifiLockBanner, setWifiLockBanner] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wallpaperFileRef = useRef<HTMLInputElement | null>(null);

  const fullName = `${state.profile.firstName} ${state.profile.lastName}`.trim() || 'Guest';
  const currentWallpaperUrl = resolveWallpaperUrl(state.wallpaper, state.customWallpaperUrl);
  const activeFontPreset = WIN_FONTS.find((f) => f.id === state.fontFamily) || WIN_FONTS[0];

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProfileName(firstName, lastName);
    if (!check.valid) {
      setProfileError(check.error || 'Please enter a valid name.');
      return;
    }
    setProfileError(null);
    onUpdateProfile({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      avatarUrl,
    });
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 2500);
  };

  const handleCreateAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProfileName(newAccFirst, newAccLast);
    if (!check.valid) {
      setNewAccError(check.error || 'Enter a valid first name.');
      return;
    }
    if (newAccPin.trim().length > 0) {
      const pinCheck = validatePinCode(newAccPin.trim());
      if (!pinCheck.valid) {
        setNewAccError(pinCheck.error || 'PIN must be 4–12 digits.');
        return;
      }
    }
    setNewAccError(null);
    const createdId = onCreateAccount({
      firstName: newAccFirst.trim(),
      lastName: newAccLast.trim(),
      pinCode: newAccPin.trim() || undefined,
      avatarUrl:
        AVATAR_PRESETS[(state.accounts.length % (AVATAR_PRESETS.length - 1)) + 1]?.url ||
        AVATAR_PRESETS[0].url,
    });
    setNewAccFirst('');
    setNewAccLast('');
    setNewAccPin('');
    setShowAddAccount(false);
    onSwitchAccount(createdId);
  };

  const handleUploadPicture = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        ctx.drawImage(img, sx, sy, size, size, 0, 0, 96, 96);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setAvatarUrl(compressed);
        onUpdateProfile({
          firstName: firstName.trim() || state.profile.firstName,
          lastName: lastName.trim(),
          avatarUrl: compressed,
        });
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBgError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 270;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const targetRatio = canvas.width / canvas.height;
        const imgRatio = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (imgRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        let quality = 0.68;
        let compressed = canvas.toDataURL('image/jpeg', quality);
        while (compressed.length > 19000 && quality > 0.25) {
          quality -= 0.12;
          compressed = canvas.toDataURL('image/jpeg', quality);
        }
        if (compressed.length > 19800) {
          setBgError('Image is too complex after compression. Try a simpler image or URL.');
          return;
        }
        onUpdateTheme(state.theme, 'custom', compressed);
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCustomBgUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = customBgInput.trim();
    if (!url || !/^https?:\/\//i.test(url)) {
      setBgError('Enter a valid image URL starting with https:// or http://');
      return;
    }
    setBgError(null);
    onUpdateTheme(state.theme, 'custom', url.slice(0, 20000));
  };

  const handleTriggerWifiAdminLock = () => {
    setWifiLockBanner(true);
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePinCode(pinDraft);
    if (!check.valid) {
      setPinError(check.error || 'PIN must be 4 to 12 digits.');
      return;
    }
    setPinError(null);
    onUpdatePin(true, pinDraft.trim());
    setPinSavedToast(true);
    setTimeout(() => setPinSavedToast(false), 2500);
  };

  const handleDisablePin = () => {
    setPinError(null);
    setPinDraft('');
    onUpdatePin(false, '');
    setPinSavedToast(true);
    setTimeout(() => setPinSavedToast(false), 2500);
  };

  return (
    <div className="flex-1 min-h-0 flex bg-[#F3F3F3] dark:bg-[#202020] text-slate-900 dark:text-slate-100">
      {/* Left Navigation Sidebar */}
      <aside className="w-56 sm:w-64 shrink-0 border-r border-black/5 dark:border-white/5 p-3 flex flex-col gap-3 overflow-y-auto bg-[#F3F3F3]/80 dark:bg-[#202020]/80">
        {/* Account Quick Header */}
        <button
          type="button"
          onClick={() => setSection('accounts')}
          className="flex items-center gap-3 p-2.5 rounded-[8px] hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-left"
        >
          <img
            src={state.profile.avatarUrl}
            alt={fullName}
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-full object-cover bg-slate-200 dark:bg-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{fullName}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {firebaseUser?.email || `${state.accounts.length} account${state.accounts.length > 1 ? 's' : ''}`}
            </div>
          </div>
        </button>

        <nav aria-label="Settings categories" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-[6px] text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-nav-indicator"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0067C0] dark:bg-[#60CDFF]"
                  />
                )}
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto p-6 sm:p-8">
        <motion.div
          key={section}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl space-y-6"
        >
          {/* ACCOUNTS SECTION */}
          {section === 'accounts' && (
            <>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Accounts</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Switch between Windows accounts, customize your profile photo, or set a Windows Hello PIN.
                </p>
              </div>

              {/* Multi-Account List & Switcher */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Accounts on this PC</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Each account keeps its own name, PIN, background, custom font, and Store apps.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddAccount((v) => !v);
                      setNewAccError(null);
                    }}
                    className="px-3.5 py-2 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{showAddAccount ? 'Cancel' : 'Add account'}</span>
                  </button>
                </div>

                {showAddAccount && (
                  <form
                    onSubmit={handleCreateAccountSubmit}
                    className="p-4 rounded-[8px] bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 space-y-3"
                  >
                    <div className="text-xs font-semibold">Create new Windows account</div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="text"
                        value={newAccFirst}
                        onChange={(e) => setNewAccFirst(e.target.value)}
                        placeholder="First name (e.g. Stephan)"
                        maxLength={60}
                        className="px-3 py-2 rounded-[6px] bg-white dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                      />
                      <input
                        type="text"
                        value={newAccLast}
                        onChange={(e) => setNewAccLast(e.target.value)}
                        placeholder="Last name (optional)"
                        maxLength={60}
                        className="px-3 py-2 rounded-[6px] bg-white dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={12}
                        value={newAccPin}
                        onChange={(e) => setNewAccPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="PIN (optional 4–12 digits)"
                        className="px-3 py-2 rounded-[6px] bg-white dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                      />
                    </div>
                    {newAccError && (
                      <p role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
                        {newAccError}
                      </p>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium"
                      >
                        Create &amp; switch
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {state.accounts.map((acc) => {
                    const accName = `${acc.profile.firstName} ${acc.profile.lastName}`.trim() || 'Guest';
                    const isActive = acc.id === state.activeAccountId;
                    return (
                      <div
                        key={acc.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-[8px] border transition-colors ${
                          isActive
                            ? 'bg-blue-50/70 dark:bg-blue-500/10 border-[#0067C0]/40 dark:border-[#60CDFF]/40'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={acc.profile.avatarUrl}
                            alt={accName}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-full object-cover shrink-0 bg-slate-200 dark:bg-slate-700"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate flex items-center gap-2">
                              <span>{accName}</span>
                              {isActive && (
                                <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#0067C0]/15 text-[#0067C0] dark:text-[#60CDFF]">
                                  Signed in
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                              <span className="flex items-center gap-1">
                                {acc.pinEnabled ? (
                                  <>
                                    <KeyRound className="w-3 h-3" /> PIN protected
                                  </>
                                ) : (
                                  'No PIN'
                                )}
                              </span>
                              <span>·</span>
                              <span>{acc.installedApps.length} Store apps</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => onSwitchAccount(acc.id)}
                              className="px-3 py-1.5 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium transition-colors"
                            >
                              Switch
                            </button>
                          )}
                          {state.accounts.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Remove ${accName}`}
                              onClick={() => onRemoveAccount(acc.id)}
                              className="p-1.5 rounded-[6px] border border-slate-300 dark:border-white/15 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Account Preview Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={avatarUrl}
                      alt={fullName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover bg-slate-200 dark:bg-slate-700 border border-black/10 dark:border-white/10"
                    />
                    <button
                      type="button"
                      aria-label="Upload custom profile picture"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#0067C0] text-white flex items-center justify-center shadow hover:bg-[#005BA6] transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadPicture}
                      className="hidden"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-semibold truncate">{fullName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Windows 11 Account · Administrator
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {firebaseUser
                        ? `Cloud sync active (${firebaseUser.email})`
                        : 'Saved locally — connect Google below to sync to Firebase'}
                    </div>
                  </div>
                </div>

                {firebaseUser ? (
                  <button
                    type="button"
                    onClick={() => void onGoogleSignOut()}
                    className="px-4 py-2 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign out of Firebase
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onGoogleSignIn()}
                    className="px-4 py-2 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Sign in to sync with Firebase</span>
                  </button>
                )}
              </div>

              {/* Customize Name & Profile Picture Form */}
              <form
                onSubmit={handleSaveAccount}
                className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 space-y-5"
              >
                <div>
                  <h2 className="text-sm font-semibold">Edit active account profile</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Update first name, last name, or avatar for {fullName}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      First name
                    </span>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      maxLength={60}
                      placeholder="Enter first name"
                      className="w-full px-3 py-2 rounded-[6px] bg-[#F9F9F9] dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Last name
                    </span>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      maxLength={60}
                      placeholder="Enter last name"
                      className="w-full px-3 py-2 rounded-[6px] bg-[#F9F9F9] dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                    />
                  </label>
                </div>

                {/* Profile Picture Chooser */}
                <div className="space-y-2.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                    Your picture
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {AVATAR_PRESETS.map((preset) => {
                      const selected = avatarUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setAvatarUrl(preset.url);
                            onUpdateProfile({
                              firstName: firstName.trim() || state.profile.firstName,
                              lastName: lastName.trim(),
                              avatarUrl: preset.url,
                            });
                          }}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-[8px] border text-xs font-medium transition-colors ${
                            selected
                              ? 'border-[#0067C0] bg-blue-50/70 dark:bg-blue-500/15 text-[#0067C0] dark:text-[#60CDFF]'
                              : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover"
                          />
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2.5 rounded-[8px] border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-medium flex items-center gap-2 transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Choose a file</span>
                    </button>
                  </div>
                </div>

                {profileError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
                    {profileError}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {syncStatus === 'saving'
                      ? 'Saving changes...'
                      : profileSavedToast
                        ? 'Account profile updated'
                        : 'Updates Start Menu and Lock screen immediately'}
                  </span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    {profileSavedToast && <Check className="w-3.5 h-3.5" />}
                    <span>Save account</span>
                  </button>
                </div>
              </form>

              {/* Windows Hello Sign-in Options (Optional PIN) */}
              <form
                onSubmit={handleSavePin}
                className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold">Sign-in options (Windows Hello PIN)</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {state.pinEnabled
                        ? `A PIN is required when switching to ${fullName}.`
                        : 'Optional: leave disabled to sign in with one click, or set a 4–12 digit PIN.'}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-medium px-2.5 py-1 rounded-[5px] shrink-0 ${
                      state.pinEnabled
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-[#0067C0] dark:text-[#60CDFF]'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {state.pinEnabled ? 'PIN active' : 'No PIN required'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <label className="flex-1 block space-y-1.5">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Windows Hello PIN (4–12 digits)
                    </span>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={12}
                      value={pinDraft}
                      onChange={(e) => {
                        setPinDraft(e.target.value.replace(/\D/g, ''));
                        if (pinError) setPinError(null);
                      }}
                      placeholder="Enter 4–12 digit PIN"
                      className="w-full px-3 py-2 rounded-[6px] bg-[#F9F9F9] dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                    />
                  </label>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      {pinSavedToast && <Check className="w-3.5 h-3.5" />}
                      <span>{state.pinEnabled ? 'Update PIN' : 'Enable PIN'}</span>
                    </button>
                    {state.pinEnabled && (
                      <button
                        type="button"
                        onClick={handleDisablePin}
                        className="px-3.5 py-2 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/10 transition-colors"
                      >
                        Remove PIN
                      </button>
                    )}
                  </div>
                </div>

                {pinError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
                    {pinError}
                  </p>
                )}
              </form>
            </>
          )}

          {/* NETWORK & INTERNET -> WI-FI SECTION */}
          {section === 'network' && (
            <>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Network & internet</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Wi-Fi connection and organization network policy settings.
                </p>
              </div>

              {/* Connected Overview Card */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-[10px] bg-blue-50 dark:bg-blue-500/15 text-[#0067C0] dark:text-[#60CDFF] flex items-center justify-center shrink-0">
                    <Wifi className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold">0250-WIFI</span>
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        · Connected, secured
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      IPv4 · Ultraviolet Proxy Tunnel Active · Managed by organization
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTriggerWifiAdminLock}
                  className="px-3.5 py-2 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                >
                  Disconnect
                </button>
              </div>

              {/* Administrator Policy Lock Alert */}
              {wifiLockBanner && (
                <div
                  role="alert"
                  className="p-4 rounded-[10px] bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/60 flex items-start gap-3 text-amber-950 dark:text-amber-100"
                >
                  <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-sm font-semibold">
                      Your administrator doesn&apos;t let you change the Wi-Fi
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-200/90">
                      Some of these settings are managed by your organization. This device is locked
                      to <span className="font-semibold">0250-WIFI</span>.
                    </p>
                  </div>
                </div>
              )}

              {/* Wi-Fi Control & Available Networks */}
              <div className="rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 divide-y divide-black/5 dark:divide-white/5">
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium">Wi-Fi</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Connected to 0250-WIFI (Policy locked)
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" /> Managed
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={true}
                      aria-label="Toggle Wi-Fi"
                      onClick={handleTriggerWifiAdminLock}
                      className="w-11 h-6 rounded-full bg-[#0067C0] p-0.5 flex items-center justify-end transition-colors"
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setWifiExpanded((v) => !v)}
                      className="text-sm font-medium hover:underline"
                    >
                      {wifiExpanded ? 'Hide available networks' : 'Show available networks'}
                    </button>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      4 networks nearby
                    </span>
                  </div>

                  {wifiExpanded && (
                    <div className="space-y-1.5 pt-1">
                      {WIFI_NETWORKS.map((net) => (
                        <div
                          key={net.ssid}
                          className={`flex items-center justify-between p-3 rounded-[8px] border ${
                            net.connected
                              ? 'bg-blue-50/70 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30'
                              : 'border-slate-200/80 dark:border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Wifi
                              className={`w-4 h-4 ${
                                net.connected
                                  ? 'text-[#0067C0] dark:text-[#60CDFF]'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            />
                            <div>
                              <div className="text-xs font-semibold flex items-center gap-2">
                                <span>{net.ssid}</span>
                                {net.connected && (
                                  <span className="text-[11px] font-medium text-[#0067C0] dark:text-[#60CDFF]">
                                    Connected
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {net.secured ? 'Secured' : 'Open'} · Signal {net.signal}%
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleTriggerWifiAdminLock}
                            className="px-3 py-1.5 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                          >
                            {net.connected ? 'Disconnect' : 'Connect'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* PERSONALIZATION SECTION (Theme + 5 Wallpapers + Custom Background + 7 Custom Fonts) */}
          {section === 'personalization' && (
            <>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Personalization</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Customize themes, desktop backgrounds, uploaded images, and system fonts across all of Windows 11.
                </p>
              </div>

              {/* Theme Mode */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 space-y-4">
                <h2 className="text-sm font-semibold">Color mode</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateTheme('light', state.wallpaper === 'bloom-dark' ? 'bloom-light' : state.wallpaper)}
                    className={`p-3.5 rounded-[8px] border-2 text-left flex items-center justify-between transition-all ${
                      state.theme === 'light'
                        ? 'border-[#0067C0] bg-blue-50/40 dark:bg-blue-500/10'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Windows (Light)</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Bright Mica glass</div>
                    </div>
                    {state.theme === 'light' && <Check className="w-4 h-4 text-[#0067C0]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateTheme('dark', state.wallpaper === 'bloom-light' ? 'bloom-dark' : state.wallpaper)}
                    className={`p-3.5 rounded-[8px] border-2 text-left flex items-center justify-between transition-all ${
                      state.theme === 'dark'
                        ? 'border-[#60CDFF] bg-blue-500/10'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">Windows (Dark)</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Sleek dark acrylic</div>
                    </div>
                    {state.theme === 'dark' && <Check className="w-4 h-4 text-[#60CDFF]" />}
                  </button>
                </div>
              </div>

              {/* Desktop Backgrounds + Custom Upload / URL */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">Desktop background</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Pick a Windows 11 theme backdrop or add your own custom photo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => wallpaperFileRef.current?.click()}
                    className="px-3.5 py-2 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Browse photo</span>
                  </button>
                  <input
                    ref={wallpaperFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadWallpaper}
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.values(WALLPAPERS).map((wp) => {
                    const selected = state.wallpaper === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => onUpdateTheme(wp.themeHint, wp.id)}
                        className={`rounded-[8px] overflow-hidden border-2 text-left transition-all ${
                          selected
                            ? 'border-[#0067C0] dark:border-[#60CDFF] shadow-md'
                            : 'border-slate-200 dark:border-white/10 hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={wp.url}
                          alt={wp.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-24 object-cover"
                        />
                        <div className="p-2.5 flex items-center justify-between text-xs font-medium">
                          <span className="truncate">{wp.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#0067C0] dark:text-[#60CDFF] shrink-0" />}
                        </div>
                      </button>
                    );
                  })}

                  {state.customWallpaperUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateTheme(state.theme, 'custom', state.customWallpaperUrl)}
                      className={`rounded-[8px] overflow-hidden border-2 text-left transition-all ${
                        state.wallpaper === 'custom'
                          ? 'border-[#0067C0] dark:border-[#60CDFF] shadow-md'
                          : 'border-slate-200 dark:border-white/10'
                      }`}
                    >
                      <img
                        src={state.customWallpaperUrl}
                        alt="Custom background"
                        className="w-full h-24 object-cover"
                      />
                      <div className="p-2.5 flex items-center justify-between text-xs font-medium">
                        <span className="truncate">Custom image</span>
                        {state.wallpaper === 'custom' && (
                          <Check className="w-3.5 h-3.5 text-[#0067C0] dark:text-[#60CDFF] shrink-0" />
                        )}
                      </div>
                    </button>
                  )}
                </div>

                <form onSubmit={handleApplyCustomBgUrl} className="flex flex-col sm:flex-row gap-2 pt-1">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={customBgInput}
                      onChange={(e) => setCustomBgInput(e.target.value)}
                      placeholder="Paste custom background image URL (https://...)"
                      className="w-full pl-8 pr-3 py-2 rounded-[6px] bg-[#F9F9F9] dark:bg-[#1F1F1F] border border-slate-300 dark:border-white/15 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-[6px] border border-slate-300 dark:border-white/15 hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-medium shrink-0"
                  >
                    Set URL background
                  </button>
                </form>

                {bgError && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
                    {bgError}
                  </p>
                )}
              </div>

              {/* System-Wide Custom Fonts */}
              <div className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 space-y-4">
                <div className="flex items-center gap-2">
                  <Type className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
                  <div>
                    <h2 className="text-sm font-semibold">Custom fonts for everything</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Applies immediately to Start Menu, Lock screen, Desktop icons, Windows, and apps.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WIN_FONTS.map((font) => {
                    const active = state.fontFamily === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onUpdateFont(font.id)}
                        style={{ fontFamily: font.cssFamily }}
                        className={`p-3 rounded-[8px] border-2 text-left transition-all flex items-center justify-between gap-3 ${
                          active
                            ? 'border-[#0067C0] dark:border-[#60CDFF] bg-blue-50/50 dark:bg-blue-500/10'
                            : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{font.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {font.subtitle} · Aa Bb 123
                          </div>
                        </div>
                        {active && (
                          <Check className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* APPS SECTION */}
          {section === 'apps' && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight">Installed apps</h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Manage built-in Windows apps and downloads from Microsoft Store.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchApp('store')}
                  className="px-3.5 py-2 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-medium transition-colors"
                >
                  Open Microsoft Store
                </button>
              </div>

              <div className="rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 divide-y divide-black/5 dark:divide-white/5">
                {[
                  { id: 'edge' as const, name: 'Microsoft Edge', sub: 'Ultraviolet proxy.json enabled', removable: false },
                  { id: 'store' as const, name: 'Microsoft Store', sub: `${STORE_APPS.length} apps & games available`, removable: false },
                  { id: 'explorer' as const, name: 'File Explorer', sub: 'Built-in Windows system app', removable: false },
                  { id: 'calculator' as const, name: 'Calculator', sub: 'Built-in Windows system app', removable: false },
                  { id: 'notepad' as const, name: 'Notepad', sub: 'Built-in Windows system app', removable: false },
                  { id: 'terminal' as const, name: 'Terminal', sub: 'Built-in Windows system app', removable: false },
                  { id: 'camera' as const, name: 'Camera', sub: 'Built-in Windows system app', removable: false },
                  ...STORE_APPS.filter((a) => state.installedApps.includes(a.id)).map((a) => ({
                    id: a.id,
                    name: a.name,
                    sub: `${a.publisher} · ${a.sizeLabel}`,
                    removable: true,
                  })),
                ].map((app) => (
                  <div key={app.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {getAppIcon(app.id, 'w-8 h-8 shrink-0')}
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{app.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {app.sub}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLaunchApp(app.id)}
                        className="px-3 py-1.5 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/10 transition-colors"
                      >
                        Open
                      </button>
                      {app.removable && (
                        <button
                          type="button"
                          aria-label={`Uninstall ${app.name}`}
                          onClick={() => onUninstallApp(app.id as StoreAppId)}
                          className="p-1.5 rounded-[6px] border border-slate-300 dark:border-white/15 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* SYSTEM SECTION */}
          {section === 'system' && (
            <>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">System</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Device overview, display, and system configuration.
                </p>
              </div>

              <div className="p-5 rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-10 rounded-[6px] overflow-hidden border border-black/10 dark:border-white/10 shrink-0">
                    <img
                      src={currentWallpaperUrl}
                      alt="Wallpaper preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="text-base font-semibold">WIN11-WEB-DESKTOP</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Windows 11 Pro · 0250-WIFI · Signed in as {fullName}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSection('accounts')}
                  className="px-3 py-1.5 rounded-[6px] border border-slate-300 dark:border-white/15 text-xs font-medium hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                >
                  Edit account
                </button>
              </div>

              <div className="rounded-[10px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/5 divide-y divide-black/5 dark:divide-white/5">
                <button
                  type="button"
                  onClick={() => setSection('network')}
                  className="w-full p-4 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.03] text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Wifi className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
                    <div>
                      <div className="text-sm font-medium">Network & Wi-Fi</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Connected to 0250-WIFI (Managed)
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setSection('personalization')}
                  className="w-full p-4 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.03] text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Monitor className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <div>
                      <div className="text-sm font-medium">Display, Background &amp; Font</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {state.theme === 'dark' ? 'Dark mode' : 'Light mode'} · {activeFontPreset.name}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <RotateCcw className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    <div>
                      <div className="text-sm font-medium">Installed Store Apps</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {state.installedApps.length} of {STORE_APPS.length} Store apps installed
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchApp('store')}
                    className="text-xs font-medium text-[#0067C0] dark:text-[#60CDFF] hover:underline"
                  >
                    Open Store
                  </button>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
};
