import { GUEST_AVATAR_URL } from '../data/storeApps';
import type {
  AccountSlot,
  DesktopState,
  StoreAppId,
  ThemeMode,
  WallpaperId,
  WinFontId,
} from '../types/os';

export function buildSlotFromDesktop(state: DesktopState, id?: string): AccountSlot {
  return {
    id: id || state.activeAccountId || 'acc-primary',
    profile: { ...state.profile },
    pinEnabled: state.pinEnabled,
    pinCode: state.pinCode,
    theme: state.theme,
    wallpaper: state.wallpaper,
    customWallpaperUrl: state.customWallpaperUrl || '',
    fontFamily: state.fontFamily || 'segoe',
    installedApps: [...state.installedApps],
  };
}

export function syncActiveAccountIntoList(state: DesktopState): DesktopState {
  const activeId = state.activeAccountId || 'acc-primary';
  const currentSlot = buildSlotFromDesktop(state, activeId);
  const existingIdx = state.accounts.findIndex((a) => a.id === activeId);
  const nextAccounts =
    existingIdx >= 0
      ? state.accounts.map((a, idx) => (idx === existingIdx ? currentSlot : a))
      : [...state.accounts, currentSlot];

  return {
    ...state,
    activeAccountId: activeId,
    accounts: nextAccounts,
  };
}

export function createAccountSlot(input: {
  firstName: string;
  lastName?: string;
  avatarUrl?: string;
  pinCode?: string;
  theme?: ThemeMode;
  wallpaper?: WallpaperId;
  customWallpaperUrl?: string;
  fontFamily?: WinFontId;
  installedApps?: StoreAppId[];
}): AccountSlot {
  const cleanFirst = input.firstName.trim().slice(0, 60) || 'Guest';
  const cleanLast = (input.lastName || '').trim().slice(0, 60);
  const cleanPin =
    typeof input.pinCode === 'string' && /^[0-9]{4,12}$/.test(input.pinCode.trim())
      ? input.pinCode.trim()
      : '';
  const pinEnabled = cleanPin.length >= 4;

  return {
    id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    profile: {
      firstName: cleanFirst,
      lastName: cleanLast,
      avatarUrl: input.avatarUrl?.trim() || GUEST_AVATAR_URL,
    },
    pinEnabled,
    pinCode: pinEnabled ? cleanPin : '',
    theme: input.theme === 'dark' ? 'dark' : 'light',
    wallpaper: input.wallpaper || (input.theme === 'dark' ? 'bloom-dark' : 'bloom-light'),
    customWallpaperUrl: input.customWallpaperUrl || '',
    fontFamily: input.fontFamily || 'segoe',
    installedApps: input.installedApps ? [...input.installedApps] : [],
  };
}

export function switchToAccountSlot(state: DesktopState, targetAccountId: string): DesktopState {
  const synced = syncActiveAccountIntoList(state);
  const target = synced.accounts.find((a) => a.id === targetAccountId);
  if (!target) return synced;

  return {
    ...synced,
    activeAccountId: target.id,
    profile: { ...target.profile },
    pinEnabled: target.pinEnabled,
    pinCode: target.pinCode,
    theme: target.theme,
    wallpaper: target.wallpaper,
    customWallpaperUrl: target.customWallpaperUrl || '',
    fontFamily: target.fontFamily || 'segoe',
    installedApps: [...target.installedApps],
  };
}

export function removeAccountSlot(state: DesktopState, accountId: string): DesktopState {
  const synced = syncActiveAccountIntoList(state);
  if (synced.accounts.length <= 1) return synced;
  const remaining = synced.accounts.filter((a) => a.id !== accountId);
  if (remaining.length === 0) return synced;

  if (synced.activeAccountId === accountId) {
    const fallback = remaining[0];
    return {
      ...synced,
      accounts: remaining,
      activeAccountId: fallback.id,
      profile: { ...fallback.profile },
      pinEnabled: fallback.pinEnabled,
      pinCode: fallback.pinCode,
      theme: fallback.theme,
      wallpaper: fallback.wallpaper,
      customWallpaperUrl: fallback.customWallpaperUrl || '',
      fontFamily: fallback.fontFamily || 'segoe',
      installedApps: [...fallback.installedApps],
    };
  }

  return {
    ...synced,
    accounts: remaining,
  };
}
