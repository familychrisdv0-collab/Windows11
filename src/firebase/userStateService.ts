import { signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AVATAR_PRESETS, DEFAULT_BOOKMARKS, GUEST_AVATAR_URL } from '../data/storeApps';
import type {
  AccountSlot,
  DesktopState,
  EdgeBookmark,
  StoreAppId,
  WallpaperId,
  WinFontId,
} from '../types/os';
import { DEFAULT_UV_PROXY_CONFIG } from '../utils/uvCodec';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './client';

const LOCAL_STORAGE_KEY = 'win11_desktop_state_v1';
const LEGACY_DEFAULT_AVATAR = AVATAR_PRESETS.find((p) => p.id === 'preset-1')?.url;

const STORE_APP_IDS: ReadonlySet<StoreAppId> = new Set([
  'classblox',
  'yt',
  'paint',
  'clock',
  'minesweeper',
  'weather',
  'obs',
  'streamloader',
  'snake',
  'tictactoe',
  'piano',
  'music',
  'todo',
  'calendar',
  'minecraft',
  'mystery',
]);

const WALLPAPER_IDS: ReadonlySet<WallpaperId> = new Set([
  'bloom-light',
  'bloom-dark',
  'sunset-glow',
  'emerald-peaks',
  'midnight-aurora',
  'custom',
]);

const FONT_IDS: ReadonlySet<WinFontId> = new Set([
  'segoe',
  'inter',
  'jakarta',
  'poppins',
  'grotesk',
  'serif',
  'mono',
]);

export function isStoreAppId(value: unknown): value is StoreAppId {
  return typeof value === 'string' && STORE_APP_IDS.has(value as StoreAppId);
}

export function sanitizeWallpaperId(value: unknown): WallpaperId {
  return typeof value === 'string' && WALLPAPER_IDS.has(value as WallpaperId)
    ? (value as WallpaperId)
    : 'bloom-light';
}

export function sanitizeFontId(value: unknown): WinFontId {
  return typeof value === 'string' && FONT_IDS.has(value as WinFontId)
    ? (value as WinFontId)
    : 'segoe';
}

const DEFAULT_PRIMARY_ACCOUNT: AccountSlot = {
  id: 'acc-primary',
  profile: {
    firstName: 'Guest',
    lastName: '',
    avatarUrl: GUEST_AVATAR_URL,
  },
  pinEnabled: false,
  pinCode: '',
  theme: 'light',
  wallpaper: 'bloom-light',
  customWallpaperUrl: '',
  fontFamily: 'segoe',
  installedApps: [],
};

export const INITIAL_DESKTOP_STATE: DesktopState = {
  activeAccountId: DEFAULT_PRIMARY_ACCOUNT.id,
  accounts: [{ ...DEFAULT_PRIMARY_ACCOUNT, profile: { ...DEFAULT_PRIMARY_ACCOUNT.profile }, installedApps: [] }],
  profile: { ...DEFAULT_PRIMARY_ACCOUNT.profile },
  pinEnabled: false,
  pinCode: '',
  theme: 'light',
  wallpaper: 'bloom-light',
  customWallpaperUrl: '',
  fontFamily: 'segoe',
  installedApps: [],
  proxyConfig: { ...DEFAULT_UV_PROXY_CONFIG },
  bookmarks: [...DEFAULT_BOOKMARKS],
};

function sanitizeAccountSlot(raw: Partial<AccountSlot> | undefined, fallbackId: string): AccountSlot {
  const safeId =
    typeof raw?.id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.id) ? raw.id : fallbackId;
  const rawFirst = raw?.profile?.firstName?.trim() || '';
  const rawLast = raw?.profile?.lastName?.trim() || '';
  const isLegacyDefaultName =
    !rawFirst || (rawFirst === 'Windows' && rawLast === 'User');
  const rawAvatar = raw?.profile?.avatarUrl || '';
  const avatarUrl =
    !rawAvatar || (isLegacyDefaultName && rawAvatar === LEGACY_DEFAULT_AVATAR)
      ? GUEST_AVATAR_URL
      : rawAvatar.slice(0, 20000);
  const rawPin =
    typeof raw?.pinCode === 'string' && /^[0-9]{4,12}$/.test(raw.pinCode) ? raw.pinCode : '';
  const pinEnabled = Boolean(raw?.pinEnabled && rawPin.length >= 4);

  return {
    id: safeId,
    profile: {
      firstName: isLegacyDefaultName ? 'Guest' : rawFirst.slice(0, 60),
      lastName: isLegacyDefaultName ? '' : rawLast.slice(0, 60),
      avatarUrl,
    },
    pinEnabled,
    pinCode: pinEnabled ? rawPin : '',
    theme: raw?.theme === 'dark' ? 'dark' : 'light',
    wallpaper: sanitizeWallpaperId(raw?.wallpaper),
    customWallpaperUrl:
      typeof raw?.customWallpaperUrl === 'string' ? raw.customWallpaperUrl.slice(0, 20000) : '',
    fontFamily: sanitizeFontId(raw?.fontFamily),
    installedApps: Array.isArray(raw?.installedApps)
      ? raw.installedApps.filter(isStoreAppId).slice(0, 20)
      : [],
  };
}

export function loadLocalState(): DesktopState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return INITIAL_DESKTOP_STATE;
    const parsed = JSON.parse(raw) as Partial<DesktopState>;

    const topSlot = sanitizeAccountSlot(
      {
        id:
          typeof parsed.activeAccountId === 'string' &&
          /^[a-zA-Z0-9_-]{1,128}$/.test(parsed.activeAccountId)
            ? parsed.activeAccountId
            : 'acc-primary',
        profile: parsed.profile,
        pinEnabled: parsed.pinEnabled,
        pinCode: parsed.pinCode,
        theme: parsed.theme,
        wallpaper: parsed.wallpaper,
        customWallpaperUrl: parsed.customWallpaperUrl,
        fontFamily: parsed.fontFamily,
        installedApps: parsed.installedApps,
      },
      'acc-primary',
    );

    const parsedAccounts = Array.isArray(parsed.accounts)
      ? parsed.accounts
          .slice(0, 12)
          .map((item, idx) => sanitizeAccountSlot(item, `acc-${idx + 1}`))
      : [];

    const hasActiveInList = parsedAccounts.some((a) => a.id === topSlot.id);
    const accounts =
      parsedAccounts.length > 0
        ? hasActiveInList
          ? parsedAccounts.map((a) => (a.id === topSlot.id ? topSlot : a))
          : [topSlot, ...parsedAccounts]
        : [topSlot];

    return {
      activeAccountId: topSlot.id,
      accounts,
      profile: topSlot.profile,
      pinEnabled: topSlot.pinEnabled,
      pinCode: topSlot.pinCode,
      theme: topSlot.theme,
      wallpaper: topSlot.wallpaper,
      customWallpaperUrl: topSlot.customWallpaperUrl,
      fontFamily: topSlot.fontFamily,
      installedApps: topSlot.installedApps,
      proxyConfig: {
        ...DEFAULT_UV_PROXY_CONFIG,
        ...(parsed.proxyConfig || {}),
      },
      bookmarks:
        Array.isArray(parsed.bookmarks) && parsed.bookmarks.length > 0
          ? parsed.bookmarks.map((bm) =>
              bm.id === 'bm-classblox' || bm.url.includes('sites.google.com/nv.ccsd.net/classblox')
                ? { ...bm, url: 'https://classbloxc.netlify.app' }
                : bm,
            )
          : [...DEFAULT_BOOKMARKS],
    };
  } catch {
    return INITIAL_DESKTOP_STATE;
  }
}

export function saveLocalState(state: DesktopState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export async function signInWithGoogleAccount() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutGoogleAccount() {
  return signOut(auth);
}

function sanitizeForFirestore(uid: string, state: DesktopState) {
  const activeAccountId =
    /^[a-zA-Z0-9_-]{1,128}$/.test(state.activeAccountId) ? state.activeAccountId : 'acc-primary';
  const firstName = (state.profile.firstName.trim() || 'Guest').slice(0, 60);
  const lastName = state.profile.lastName.trim().slice(0, 60);
  const avatarUrl = (state.profile.avatarUrl || GUEST_AVATAR_URL).slice(0, 20000);
  const wallpaper = sanitizeWallpaperId(state.wallpaper);
  const customWallpaperUrl = (state.customWallpaperUrl || '').slice(0, 20000);
  const fontFamily = sanitizeFontId(state.fontFamily);
  const installedApps = state.installedApps.filter(isStoreAppId).slice(0, 20);
  const proxyPrefix = (state.proxyConfig.prefix.trim() || '/api/uv/service/').slice(0, 120);
  const proxySearchEngine = (
    state.proxyConfig.searchEngine.trim() || DEFAULT_UV_PROXY_CONFIG.searchEngine
  ).slice(0, 256);

  const validPin = /^[0-9]{4,12}$/.test(state.pinCode) ? state.pinCode : '';
  const pinEnabled = Boolean(state.pinEnabled && validPin.length >= 4);

  return {
    ownerId: uid,
    activeAccountId,
    firstName,
    lastName,
    avatarUrl,
    pinEnabled,
    pinCode: pinEnabled ? validPin : '',
    theme: state.theme,
    wallpaper,
    customWallpaperUrl,
    fontFamily,
    installedApps,
    proxyCodec: state.proxyConfig.codec,
    proxyPrefix,
    proxyEnabled: Boolean(state.proxyConfig.enabled),
    proxySearchEngine,
    proxyStripHeaders: Boolean(state.proxyConfig.stripFrameHeaders),
  };
}

export async function fetchUserStateFromFirestore(
  uid: string,
): Promise<{ state: Partial<DesktopState>; exists: boolean }> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return { state: {}, exists: false };
    }
    const data = snap.data();
    const remoteFirst = typeof data.firstName === 'string' ? data.firstName.trim() : '';
    const remoteLast = typeof data.lastName === 'string' ? data.lastName.trim() : '';
    const isLegacyRemoteDefault =
      !remoteFirst || (remoteFirst === 'Windows' && remoteLast === 'User');
    const remoteAvatar = typeof data.avatarUrl === 'string' ? data.avatarUrl : '';
    const activeAccountId =
      typeof data.activeAccountId === 'string' &&
      /^[a-zA-Z0-9_-]{1,128}$/.test(data.activeAccountId)
        ? data.activeAccountId
        : 'acc-primary';

    return {
      exists: true,
      state: {
        activeAccountId,
        profile: {
          firstName: isLegacyRemoteDefault ? 'Guest' : remoteFirst,
          lastName: isLegacyRemoteDefault ? '' : remoteLast,
          avatarUrl:
            !remoteAvatar || (isLegacyRemoteDefault && remoteAvatar === LEGACY_DEFAULT_AVATAR)
              ? GUEST_AVATAR_URL
              : remoteAvatar,
        },
        pinEnabled:
          typeof data.pinEnabled === 'boolean' &&
          typeof data.pinCode === 'string' &&
          /^[0-9]{4,12}$/.test(data.pinCode)
            ? data.pinEnabled
            : false,
        pinCode:
          typeof data.pinCode === 'string' && /^[0-9]{4,12}$/.test(data.pinCode)
            ? data.pinCode
            : '',
        theme: data.theme === 'dark' ? 'dark' : 'light',
        wallpaper: sanitizeWallpaperId(data.wallpaper),
        customWallpaperUrl:
          typeof data.customWallpaperUrl === 'string' ? data.customWallpaperUrl.slice(0, 20000) : '',
        fontFamily: sanitizeFontId(data.fontFamily),
        installedApps: Array.isArray(data.installedApps)
          ? data.installedApps.filter(isStoreAppId).slice(0, 20)
          : [],
        proxyConfig: {
          prefix:
            typeof data.proxyPrefix === 'string'
              ? data.proxyPrefix
              : DEFAULT_UV_PROXY_CONFIG.prefix,
          bare: DEFAULT_UV_PROXY_CONFIG.bare,
          codec:
            data.proxyCodec === 'plain' || data.proxyCodec === 'base64'
              ? data.proxyCodec
              : 'xor',
          enabled: typeof data.proxyEnabled === 'boolean' ? data.proxyEnabled : true,
          stripFrameHeaders:
            typeof data.proxyStripHeaders === 'boolean' ? data.proxyStripHeaders : true,
          searchEngine:
            typeof data.proxySearchEngine === 'string'
              ? data.proxySearchEngine
              : DEFAULT_UV_PROXY_CONFIG.searchEngine,
        },
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncUserStateToFirestore(
  uid: string,
  state: DesktopState,
  remoteExists: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  const payload = sanitizeForFirestore(uid, state);
  try {
    if (!remoteExists) {
      await setDoc(doc(db, 'users', uid), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        activeAccountId: payload.activeAccountId,
        firstName: payload.firstName,
        lastName: payload.lastName,
        avatarUrl: payload.avatarUrl,
        pinEnabled: payload.pinEnabled,
        pinCode: payload.pinCode,
        theme: payload.theme,
        wallpaper: payload.wallpaper,
        customWallpaperUrl: payload.customWallpaperUrl,
        fontFamily: payload.fontFamily,
        installedApps: payload.installedApps,
        proxyCodec: payload.proxyCodec,
        proxyPrefix: payload.proxyPrefix,
        proxyEnabled: payload.proxyEnabled,
        proxySearchEngine: payload.proxySearchEngine,
        proxyStripHeaders: payload.proxyStripHeaders,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, remoteExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchUserAccountsFromFirestore(uid: string): Promise<AccountSlot[]> {
  const path = `users/${uid}/accounts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'accounts'),
      where('ownerId', '==', uid),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return sanitizeAccountSlot(
        {
          id: d.id,
          profile: {
            firstName: typeof data.firstName === 'string' ? data.firstName : 'Guest',
            lastName: typeof data.lastName === 'string' ? data.lastName : '',
            avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : GUEST_AVATAR_URL,
          },
          pinEnabled: typeof data.pinEnabled === 'boolean' ? data.pinEnabled : false,
          pinCode: typeof data.pinCode === 'string' ? data.pinCode : '',
          theme: data.theme === 'dark' ? 'dark' : 'light',
          wallpaper: sanitizeWallpaperId(data.wallpaper),
          customWallpaperUrl:
            typeof data.customWallpaperUrl === 'string' ? data.customWallpaperUrl : '',
          fontFamily: sanitizeFontId(data.fontFamily),
          installedApps: Array.isArray(data.installedApps)
            ? data.installedApps.filter(isStoreAppId)
            : [],
        },
        d.id,
      );
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncAccountSlotsToFirestore(
  uid: string,
  accounts: AccountSlot[],
): Promise<void> {
  const existingDocs = await getDocs(
    query(collection(db, 'users', uid, 'accounts'), where('ownerId', '==', uid), limit(20)),
  );
  const existingIds = new Set(existingDocs.docs.map((d) => d.id));
  const targetIds = new Set<string>();

  for (const slot of accounts.slice(0, 12)) {
    const safeId = slot.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'acc-primary';
    targetIds.add(safeId);
    const path = `users/${uid}/accounts/${safeId}`;
    const validPin = /^[0-9]{4,12}$/.test(slot.pinCode) ? slot.pinCode : '';
    const pinEnabled = Boolean(slot.pinEnabled && validPin.length >= 4);

    try {
      if (existingIds.has(safeId)) {
        await updateDoc(doc(db, 'users', uid, 'accounts', safeId), {
          firstName: (slot.profile.firstName.trim() || 'Guest').slice(0, 60),
          lastName: slot.profile.lastName.trim().slice(0, 60),
          avatarUrl: (slot.profile.avatarUrl || GUEST_AVATAR_URL).slice(0, 20000),
          pinEnabled,
          pinCode: pinEnabled ? validPin : '',
          theme: slot.theme === 'dark' ? 'dark' : 'light',
          wallpaper: sanitizeWallpaperId(slot.wallpaper),
          customWallpaperUrl: (slot.customWallpaperUrl || '').slice(0, 20000),
          fontFamily: sanitizeFontId(slot.fontFamily),
          installedApps: slot.installedApps.filter(isStoreAppId).slice(0, 20),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', uid, 'accounts', safeId), {
          ownerId: uid,
          accountId: safeId,
          firstName: (slot.profile.firstName.trim() || 'Guest').slice(0, 60),
          lastName: slot.profile.lastName.trim().slice(0, 60),
          avatarUrl: (slot.profile.avatarUrl || GUEST_AVATAR_URL).slice(0, 20000),
          pinEnabled,
          pinCode: pinEnabled ? validPin : '',
          theme: slot.theme === 'dark' ? 'dark' : 'light',
          wallpaper: sanitizeWallpaperId(slot.wallpaper),
          customWallpaperUrl: (slot.customWallpaperUrl || '').slice(0, 20000),
          fontFamily: sanitizeFontId(slot.fontFamily),
          installedApps: slot.installedApps.filter(isStoreAppId).slice(0, 20),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existingIds.has(safeId) ? OperationType.UPDATE : OperationType.CREATE,
        path,
      );
    }
  }

  for (const existingId of existingIds) {
    if (!targetIds.has(existingId)) {
      const path = `users/${uid}/accounts/${existingId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'accounts', existingId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    }
  }
}

export async function fetchUserBookmarksFromFirestore(uid: string): Promise<EdgeBookmark[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'bookmarks'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: typeof data.title === 'string' ? data.title : 'Bookmark',
        url: typeof data.url === 'string' ? data.url : 'https://www.youtube.com',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addBookmarkToFirestore(
  uid: string,
  bookmark: EdgeBookmark,
): Promise<void> {
  const safeId = bookmark.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || `bm_${Date.now()}`;
  const path = `users/${uid}/bookmarks/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', safeId), {
      ownerId: uid,
      title: (bookmark.title.trim() || 'Bookmark').slice(0, 120),
      url: bookmark.url.trim().slice(0, 2048),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmarkFromFirestore(uid: string, bookmarkId: string): Promise<void> {
  const safeId = bookmarkId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${uid}/bookmarks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
