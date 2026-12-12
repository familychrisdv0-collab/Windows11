import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BatteryFull,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Power,
  ShieldCheck,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import { AVATAR_PRESETS, LOCK_SCREEN_WALLPAPER } from '../data/storeApps';
import type { AccountSlot, UserProfile, WallpaperId } from '../types/os';
import { validatePinCode, validateProfileName } from '../utils/uvCodec';
import { playWindowsStartupSound, primeStartupAudio } from '../utils/winSound';

interface LockScreenProps {
  profile: UserProfile;
  accounts: AccountSlot[];
  activeAccountId: string;
  wallpaper: WallpaperId;
  customWallpaperUrl?: string;
  pinEnabled: boolean;
  pinCode: string;
  initialStage?: 'locked' | 'signin';
  volume?: number;
  onUnlock: () => void;
  onUpdatePin: (enabled: boolean, pin: string) => void;
  onSelectAccount: (accountId: string) => void;
  onCreateAccount: (input: {
    firstName: string;
    lastName?: string;
    pinCode?: string;
    avatarUrl?: string;
  }) => string;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  profile,
  accounts,
  activeAccountId,
  wallpaper,
  customWallpaperUrl,
  pinEnabled,
  pinCode,
  initialStage = 'locked',
  volume = 75,
  onUnlock,
  onUpdatePin,
  onSelectAccount,
  onCreateAccount,
}) => {
  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || 'Guest';
  const [stage, setStage] = useState<'locked' | 'signin'>(initialStage);
  const [signingIn, setSigningIn] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Sign-in state
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [settingNewPin, setSettingNewPin] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmForgotPin, setConfirmForgotPin] = useState(false);
  const [powerMenuOpen, setPowerMenuOpen] = useState(false);
  const [shakePin, setShakePin] = useState(0);

  // Add Account inline modal state
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [newAccFirst, setNewAccFirst] = useState('');
  const [newAccLast, setNewAccLast] = useState('');
  const [newAccPin, setNewAccPin] = useState('');
  const [newAccAvatar, setNewAccAvatar] = useState(AVATAR_PRESETS[1]?.url || AVATAR_PRESETS[0].url);
  const [newAccError, setNewAccError] = useState<string | null>(null);

  const pinFieldRef = useRef<HTMLInputElement | null>(null);
  const newPinFieldRef = useRef<HTMLInputElement | null>(null);
  const unlockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setStage(initialStage);
  }, [initialStage]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 5000);
    return () => {
      window.clearInterval(timer);
      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    };
  }, []);

  // Reset PIN prompt state when switching active account
  useEffect(() => {
    setPinInput('');
    setPinError(null);
    setConfirmForgotPin(false);
    setSettingNewPin(false);
    setShowOptions(false);
  }, [activeAccountId]);

  // Keyboard shortcut on Stage 1 (Space / Enter / ArrowUp / key press opens sign-in)
  useEffect(() => {
    if (stage !== 'locked') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key.length === 1) {
        e.preventDefault();
        primeStartupAudio();
        setStage('signin');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [stage]);

  // Autofocus PIN box when entering sign-in screen
  useEffect(() => {
    if (stage === 'signin' && pinEnabled && pinCode && !settingNewPin && !addAccountOpen) {
      window.setTimeout(() => pinFieldRef.current?.focus(), 160);
    } else if (stage === 'signin' && settingNewPin) {
      window.setTimeout(() => newPinFieldRef.current?.focus(), 160);
    }
  }, [stage, pinEnabled, pinCode, settingNewPin, activeAccountId, addAccountOpen]);

  const timeStr = now
    .toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
    .replace(/\s?[AP]M$/i, '');
  const dateStr = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const hasActivePin = pinEnabled && /^[0-9]{4,12}$/.test(pinCode);
  const bgImageUrl =
    wallpaper === 'custom' && customWallpaperUrl?.trim()
      ? customWallpaperUrl
      : LOCK_SCREEN_WALLPAPER;

  const triggerWelcomeAndUnlock = () => {
    if (signingIn) return;
    setSigningIn(true);
    playWindowsStartupSound(volume);
    unlockTimerRef.current = window.setTimeout(() => {
      onUnlock();
    }, 620);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput) {
      setPinError('Enter your PIN to sign in.');
      setShakePin((n) => n + 1);
      return;
    }
    if (pinInput === pinCode) {
      setPinError(null);
      setPinInput('');
      triggerWelcomeAndUnlock();
    } else {
      setPinError('The PIN is incorrect. Try again.');
      setPinInput('');
      setShakePin((n) => n + 1);
      pinFieldRef.current?.focus();
    }
  };

  const handleCreateAndUsePin = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validatePinCode(newPinInput);
    if (!check.valid) {
      setPinError(check.error || 'PIN must be 4 to 12 digits.');
      setShakePin((n) => n + 1);
      return;
    }
    setPinError(null);
    onUpdatePin(true, newPinInput.trim());
    setNewPinInput('');
    setSettingNewPin(false);
    setShowOptions(false);
    triggerWelcomeAndUnlock();
  };

  const handleRemovePin = () => {
    onUpdatePin(false, '');
    setPinInput('');
    setPinError(null);
    setConfirmForgotPin(false);
    setShowOptions(false);
  };

  const handleCreateAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameCheck = validateProfileName(newAccFirst, newAccLast);
    if (!nameCheck.valid) {
      setNewAccError(nameCheck.error || 'Enter a valid first name.');
      return;
    }
    if (newAccPin.trim().length > 0) {
      const pinCheck = validatePinCode(newAccPin.trim());
      if (!pinCheck.valid) {
        setNewAccError(pinCheck.error || 'PIN must be 4–12 digits or leave blank.');
        return;
      }
    }
    setNewAccError(null);
    primeStartupAudio();
    const createdId = onCreateAccount({
      firstName: newAccFirst.trim(),
      lastName: newAccLast.trim(),
      pinCode: newAccPin.trim() || undefined,
      avatarUrl: newAccAvatar,
    });
    onSelectAccount(createdId);
    setAddAccountOpen(false);
    setNewAccFirst('');
    setNewAccLast('');
    setNewAccPin('');
  };

  return (
    <motion.div
      role="dialog"
      aria-label={stage === 'locked' ? 'Windows 11 Lock screen' : 'Windows 11 Sign-in screen'}
      initial={{ opacity: 1, scale: 1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[1000] overflow-hidden text-white select-none"
      style={{
        backgroundImage: `url(${bgImageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Backdrop blur layer */}
      <div
        className={`absolute inset-0 transition-all duration-300 ease-out ${
          stage === 'locked'
            ? 'bg-black/10 backdrop-blur-none'
            : 'bg-black/28 backdrop-blur-[28px]'
        }`}
      />

      <AnimatePresence>
        {/* STAGE 1: WINDOWS 11 LOCK SCREEN */}
        {stage === 'locked' ? (
          <motion.div
            key="lock-curtain"
            role="button"
            tabIndex={0}
            aria-label="Click anywhere to reveal Windows 11 sign-in screen"
            initial={{ opacity: 1, y: 0, scale: 1 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -260, scale: 1.02 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              primeStartupAudio();
              setStage('signin');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                primeStartupAudio();
                setStage('signin');
              }
            }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-between pt-16 sm:pt-20 pb-8 px-8 cursor-pointer focus:outline-none"
          >
            {/* Top-center Windows 11 Clock & Date */}
            <div className="text-center space-y-2">
              <div className="text-[76px] sm:text-[96px] font-semibold leading-none tracking-tight tabular-nums drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
                {timeStr}
              </div>
              <div className="text-lg sm:text-xl font-medium text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                {dateStr}
              </div>
            </div>

            {/* Bottom prompt + right status icons */}
            <div className="w-full flex items-end justify-between">
              <div className="hidden sm:block w-36" aria-hidden="true" />
              <div className="text-xs sm:text-sm font-medium text-white/85 bg-black/25 border border-white/15 backdrop-blur-md px-4 py-1.5 rounded-[6px] shadow">
                Click anywhere or press Space to sign in
              </div>
              <div className="flex items-center gap-4 text-white/95 drop-shadow">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  <Wifi className="w-4 h-4" />
                  <span className="hidden sm:inline">0250-WIFI</span>
                </div>
                <BatteryFull className="w-5 h-5" aria-label="Battery charged" />
              </div>
            </div>
          </motion.div>
        ) : (
          /* STAGE 2: WINDOWS 11 SIGN-IN SCREEN */
          <motion.div
            key="signin-curtain"
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28, delay: 0.05 }}
            onClick={() => setPowerMenuOpen(false)}
            className="absolute inset-0 z-10 flex flex-col justify-between p-6 sm:p-8"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (signingIn) return;
                  setStage('locked');
                  setPinError(null);
                  setSettingNewPin(false);
                  setShowOptions(false);
                  setConfirmForgotPin(false);
                }}
                aria-label="Back to lock screen"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 active:scale-95 transition-all"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Lock screen</span>
              </button>
              <div className="text-xs font-medium text-white/75 tabular-nums">
                {timeStr} · {dateStr}
              </div>
            </div>

            {/* Center Sign-in Stack (Animates smoothly on account switch) */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeAccountId}
                initial={{ opacity: 0, y: 14, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-center text-center max-w-sm mx-auto w-full"
              >
                <img
                  src={profile.avatarUrl}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="w-36 h-36 sm:w-44 sm:h-44 rounded-full object-cover border-2 border-white/25 shadow-[0_18px_52px_rgba(0,0,0,0.45)] bg-slate-800"
                />
                <h1 className="mt-4 text-2xl sm:text-[30px] font-semibold tracking-tight text-white drop-shadow">
                  {fullName}
                </h1>

                {signingIn ? (
                  <div className="mt-5 flex flex-col items-center gap-3">
                    <svg className="w-7 h-7" viewBox="0 0 16 16" aria-hidden="true">
                      <circle
                        cx="8"
                        cy="8"
                        r="7"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        className="win11-spinner-circle"
                      />
                    </svg>
                    <span className="text-sm font-medium text-white/95">Welcome</span>
                  </div>
                ) : (
                  <>
                    {/* Variant 1: Setting up a new PIN right from Sign-in Options */}
                    {settingNewPin && (
                      <motion.form
                        key={`create-pin-${shakePin}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={
                          shakePin > 0
                            ? { opacity: 1, y: 0, x: [-7, 7, -5, 5, 0] }
                            : { opacity: 1, y: 0 }
                        }
                        transition={{ duration: 0.25 }}
                        onSubmit={handleCreateAndUsePin}
                        className="mt-5 w-full max-w-[272px] space-y-3"
                      >
                        <div className="text-xs text-white/85">
                          Create a Windows Hello PIN (4–12 digits)
                        </div>
                        <div className="flex items-stretch rounded-[4px] bg-[#1F1F1F]/80 border border-white/30 focus-within:border-[#60CDFF] overflow-hidden shadow-lg">
                          <input
                            ref={newPinFieldRef}
                            type={showPin ? 'text' : 'password'}
                            inputMode="numeric"
                            maxLength={12}
                            value={newPinInput}
                            onChange={(e) => {
                              setNewPinInput(e.target.value.replace(/\D/g, ''));
                              setPinError(null);
                            }}
                            placeholder="Enter new PIN"
                            aria-label="New Windows Hello PIN"
                            className="flex-1 min-w-0 px-3 py-2 bg-transparent text-sm text-white placeholder:text-white/50 focus:outline-none tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPin((v) => !v)}
                            aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                            className="px-2.5 text-white/70 hover:text-white transition-colors"
                          >
                            {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          <button
                            type="submit"
                            aria-label="Save PIN and sign in"
                            className="px-3 bg-white/15 hover:bg-white/25 active:scale-95 text-white transition-all flex items-center justify-center border-l border-white/15"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>

                        {pinError && (
                          <p role="alert" className="text-xs text-amber-200 font-medium">
                            {pinError}
                          </p>
                        )}

                        <div className="flex items-center justify-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSettingNewPin(false);
                              setNewPinInput('');
                              setPinError(null);
                            }}
                            className="text-xs text-white/80 hover:text-white underline underline-offset-4"
                          >
                            Cancel, sign in without PIN
                          </button>
                        </div>
                      </motion.form>
                    )}

                    {/* Variant 2: Active PIN required */}
                    {!settingNewPin && hasActivePin && (
                      <div className="mt-5 w-full max-w-[272px] space-y-3">
                        {!confirmForgotPin ? (
                          <motion.form
                            key={`pin-form-${shakePin}`}
                            animate={shakePin > 0 ? { x: [-7, 7, -5, 5, 0] } : { x: 0 }}
                            transition={{ duration: 0.28 }}
                            onSubmit={handlePinSubmit}
                            className="space-y-2.5"
                          >
                            <div className="flex items-stretch rounded-[4px] bg-[#1F1F1F]/80 border border-white/30 focus-within:border-[#60CDFF] overflow-hidden shadow-lg">
                              <input
                                ref={pinFieldRef}
                                type={showPin ? 'text' : 'password'}
                                inputMode="numeric"
                                maxLength={12}
                                value={pinInput}
                                onChange={(e) => {
                                  setPinInput(e.target.value.replace(/\D/g, ''));
                                  if (pinError) setPinError(null);
                                }}
                                placeholder="PIN"
                                aria-label="Windows Hello PIN"
                                className="flex-1 min-w-0 px-3 py-2 bg-transparent text-sm text-white placeholder:text-white/55 focus:outline-none tracking-widest"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPin((v) => !v)}
                                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                                className="px-2.5 text-white/70 hover:text-white transition-colors"
                              >
                                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                              <button
                                type="submit"
                                aria-label="Submit PIN"
                                className="px-3 bg-white/15 hover:bg-white/25 active:scale-95 text-white transition-all flex items-center justify-center border-l border-white/15"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>

                            {pinError && (
                              <p role="alert" className="text-xs text-amber-200 font-medium">
                                {pinError}
                              </p>
                            )}

                            <div className="flex items-center justify-center gap-4 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmForgotPin(true);
                                  setPinError(null);
                                }}
                                className="text-xs text-white/80 hover:text-white transition-colors"
                              >
                                I forgot my PIN
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowOptions((v) => !v)}
                                className="text-xs text-white/80 hover:text-white transition-colors"
                              >
                                Sign-in options
                              </button>
                            </div>
                          </motion.form>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="p-3.5 rounded-[6px] bg-[#1F1F1F]/80 border border-white/20 backdrop-blur-xl space-y-2.5 text-xs"
                          >
                            <div className="font-medium text-white">
                              Remove Windows Hello PIN requirement?
                            </div>
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={handleRemovePin}
                                className="px-3 py-1.5 rounded-[4px] bg-white/20 hover:bg-white/30 active:scale-95 font-medium text-white transition-all"
                              >
                                Remove PIN
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmForgotPin(false)}
                                className="px-3 py-1.5 rounded-[4px] border border-white/20 hover:bg-white/10 active:scale-95 text-white/85 transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          </motion.div>
                        )}

                        <AnimatePresence>
                          {showOptions && !confirmForgotPin && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 6 }}
                              transition={{ duration: 0.16 }}
                              className="flex items-center justify-center gap-2 pt-1"
                            >
                              <button
                                type="button"
                                aria-label="Sign in with Windows Hello PIN"
                                onClick={() => pinFieldRef.current?.focus()}
                                className="p-2.5 rounded-[6px] bg-white/25 border border-white/40 text-white active:scale-95 transition-transform"
                                title="Windows Hello PIN"
                              >
                                <KeyRound className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Disable PIN sign-in"
                                onClick={handleRemovePin}
                                className="px-3 py-2 rounded-[6px] bg-white/10 hover:bg-white/20 active:scale-95 border border-white/20 text-xs font-medium text-white flex items-center gap-1.5 transition-all"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>Use no PIN</span>
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}

                    {/* Variant 3: No PIN configured */}
                    {!settingNewPin && !hasActivePin && (
                      <div className="mt-5 flex flex-col items-center gap-3">
                        <button
                          type="button"
                          onClick={triggerWelcomeAndUnlock}
                          className="px-9 py-1.5 rounded-[4px] bg-white/20 hover:border-white/35 active:bg-white/30 active:border-transparent border-2 border-transparent text-[13px] font-medium text-white transition-all"
                        >
                          Sign in
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowOptions((v) => !v)}
                          className="text-xs text-white/80 hover:text-white transition-colors"
                        >
                          Sign-in options
                        </button>

                        <AnimatePresence>
                          {showOptions && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 6 }}
                              transition={{ duration: 0.16 }}
                              className="flex items-center justify-center gap-2 pt-0.5"
                            >
                              <button
                                type="button"
                                onClick={triggerWelcomeAndUnlock}
                                className="px-3 py-2 rounded-[6px] bg-white/25 border border-white/40 active:scale-95 text-xs font-medium text-white flex items-center gap-1.5 transition-transform"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                <span>No PIN</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSettingNewPin(true);
                                  setPinError(null);
                                }}
                                className="px-3 py-2 rounded-[6px] bg-white/10 hover:bg-white/20 active:scale-95 border border-white/20 text-xs font-medium text-white flex items-center gap-1.5 transition-all"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Set up a PIN</span>
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Bottom Bar: Multi-Account Switcher (Left) & System Controls (Right) */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              {/* Windows 11 Bottom-Left Account Switcher */}
              <div
                aria-label="Accounts on this PC"
                className="flex flex-col gap-1.5 max-w-[300px]"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {accounts.map((acc) => {
                    const accName = `${acc.profile.firstName} ${acc.profile.lastName}`.trim() || 'Guest';
                    const isSelected = acc.id === activeAccountId;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          if (signingIn) return;
                          primeStartupAudio();
                          onSelectAccount(acc.id);
                        }}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] border backdrop-blur-md transition-all text-left max-w-[210px] ${
                          isSelected
                            ? 'bg-white/25 border-white/45 shadow-md'
                            : 'bg-black/25 border-white/15 hover:bg-white/15'
                        }`}
                      >
                        <img
                          src={acc.profile.avatarUrl}
                          alt={accName}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover shrink-0 border border-white/30"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium truncate text-white">{accName}</div>
                        </div>
                        {acc.pinEnabled && (
                          <KeyRound
                            className="w-3 h-3 text-white/80 shrink-0"
                            aria-label="PIN protected"
                          />
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setNewAccError(null);
                      setAddAccountOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-[6px] bg-black/25 hover:bg-white/20 border border-white/15 text-xs font-medium text-white backdrop-blur-md transition-all"
                    title="Create another Windows account"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add account</span>
                  </button>
                </div>
              </div>

              <div className="relative flex items-center gap-2">
                <div
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-[6px] hover:bg-white/15 text-xs text-white/90 transition-colors"
                  title="Connected to 0250-WIFI"
                >
                  <Wifi className="w-4 h-4" />
                  <span className="hidden sm:inline">0250-WIFI</span>
                </div>

                <button
                  type="button"
                  aria-label="Lock screen"
                  onClick={() => setStage('locked')}
                  className="p-2 rounded-[6px] hover:bg-white/15 active:scale-90 text-white/90 transition-all"
                  title="Show lock screen"
                >
                  <Lock className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  aria-label="Power options"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPowerMenuOpen((v) => !v);
                  }}
                  className="p-2 rounded-[6px] hover:bg-white/15 active:scale-90 text-white/90 transition-all"
                  title="Power"
                >
                  <Power className="w-4 h-4" />
                </button>

                <AnimatePresence>
                  {powerMenuOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 12, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 bottom-11 w-40 rounded-[8px] bg-[#252525]/95 border border-white/15 backdrop-blur-xl shadow-2xl p-1 text-xs text-white"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPowerMenuOpen(false);
                          setStage('locked');
                        }}
                        className="w-full px-3 py-2 rounded-[4px] hover:bg-white/10 text-left"
                      >
                        Sleep / Lock
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPowerMenuOpen(false);
                          window.location.reload();
                        }}
                        className="w-full px-3 py-2 rounded-[4px] hover:bg-white/10 text-left"
                      >
                        Restart
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline Add Account Glass Modal */}
      <AnimatePresence>
        {addAccountOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setAddAccountOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateAccountSubmit}
              className="w-full max-w-sm rounded-[10px] bg-[#232323]/95 border border-white/15 p-5 shadow-2xl space-y-4 text-white"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Add a Windows account</h2>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setAddAccountOpen(false)}
                  className="p-1 rounded hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1 text-left">
                  <span className="text-[11px] text-white/75">First name</span>
                  <input
                    type="text"
                    value={newAccFirst}
                    onChange={(e) => setNewAccFirst(e.target.value)}
                    placeholder="e.g. Stephan"
                    maxLength={60}
                    autoFocus
                    className="w-full px-3 py-2 rounded-[6px] bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#60CDFF]"
                  />
                </label>
                <label className="block space-y-1 text-left">
                  <span className="text-[11px] text-white/75">Last name (optional)</span>
                  <input
                    type="text"
                    value={newAccLast}
                    onChange={(e) => setNewAccLast(e.target.value)}
                    placeholder="Last name"
                    maxLength={60}
                    className="w-full px-3 py-2 rounded-[6px] bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#60CDFF]"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-left">
                <span className="text-[11px] text-white/75">Optional PIN (4–12 digits)</span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={12}
                  value={newAccPin}
                  onChange={(e) => setNewAccPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Leave blank for 1-click sign-in"
                  className="w-full px-3 py-2 rounded-[6px] bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-[#60CDFF] tracking-widest"
                />
              </label>

              <div className="space-y-1.5 text-left">
                <span className="text-[11px] text-white/75 block">Account picture</span>
                <div className="flex items-center gap-2">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setNewAccAvatar(preset.url)}
                      className={`p-0.5 rounded-full border-2 transition-all ${
                        newAccAvatar === preset.url ? 'border-[#60CDFF] scale-105' : 'border-transparent opacity-75'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {newAccError && (
                <p role="alert" className="text-xs text-amber-200 font-medium">
                  {newAccError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddAccountOpen(false)}
                  className="px-3 py-1.5 rounded-[6px] border border-white/20 text-xs hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-[6px] bg-[#0067C0] hover:bg-[#005BA6] text-xs font-medium text-white"
                >
                  Create account
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
