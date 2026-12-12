import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Laptop,
  Link2,
  Link2Off,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import type { MysteryLinkStatus } from '../../hooks/useMysteryLink';
import type { LinkRole } from '../../utils/mysteryLinkHelpers';
import { MysteryLogoIcon } from '../WinIcons';

interface MysteryAppProps {
  status: MysteryLinkStatus;
  createdCode: string | null;
  pairedCode: string | null;
  role: LinkRole | null;
  error: string | null;
  isLaptop: boolean;
  onCreateCode: () => void;
  onUseCode: (code: string) => void;
  onDisconnect: () => void;
}

export const MysteryApp: React.FC<MysteryAppProps> = ({
  status,
  createdCode,
  pairedCode,
  role,
  error,
  isLaptop,
  onCreateCode,
  onUseCode,
  onDisconnect,
}) => {
  const [mode, setMode] = useState<'home' | 'create' | 'use'>('home');
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!createdCode) return;
    void navigator.clipboard?.writeText(createdCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  if (status === 'success') {
    return (
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-8 bg-gradient-to-br from-[#070B14] via-[#0F172A] to-[#1E1B4B] text-white text-center">
        <motion.div
          initial={{ scale: 0.75, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="flex flex-col items-center gap-3"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Success</h2>
          <p className="text-xs text-slate-300 max-w-xs">
            Devices linked with code <span className="font-mono font-semibold">{pairedCode}</span>.
            Closing window...
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-gradient-to-br from-[#090D16] via-[#0F172A] to-[#1E1B4B] text-slate-100 select-none">
      {/* Top Bar */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MysteryLogoIcon className="w-9 h-9 shrink-0" />
          <div>
            <h1 className="text-base font-bold tracking-wide">???</h1>
            <p className="text-[11px] text-slate-400">Laptop-to-Laptop Link Bridge</p>
          </div>
        </div>

        {status === 'linked' && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-medium">
              <Link2 className="w-3.5 h-3.5" />
              <span>Linked ({role === 'host' ? 'Host' : 'Laptop 2'})</span>
            </span>
            <button
              type="button"
              onClick={onDisconnect}
              className="px-2.5 py-1 rounded-[6px] bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-200 text-xs font-medium flex items-center gap-1 transition-colors"
            >
              <Link2Off className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center">
        {status === 'linked' ? (
          <div className="w-full max-w-md rounded-[12px] bg-white/5 border border-white/10 p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
              <Sparkles className="w-4 h-4" />
              <span>Active Link · Code {pairedCode}</span>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <li>
                <strong className="text-white">Mouse Bridge:</strong> Move your mouse up out of the
                top edge of the screen to appear on the other device.
              </li>
              <li>
                <strong className="text-white">Switch Typing:</strong> Hold{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">Tab</kbd> +{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">Enter</kbd> +{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">2</kbd> to send your
                typing to the second device.
              </li>
              <li>
                <strong className="text-white">Big Popup Message:</strong> Press{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">Ctrl</kbd> +{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">2</kbd> anywhere to
                open the bottom bar and broadcast big words.
              </li>
            </ul>
          </div>
        ) : mode === 'create' || status === 'waiting' ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-sm rounded-[12px] bg-white/5 border border-white/10 p-6 space-y-5 text-center"
          >
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Your Pairing Code
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Open ??? on another laptop, click Use Code, and enter this code.
              </p>
            </div>

            {createdCode ? (
              <div className="py-4 px-5 rounded-[10px] bg-black/40 border border-sky-400/30 flex items-center justify-center gap-3">
                <span className="text-3xl font-mono font-bold tracking-[0.22em] text-white">
                  {createdCode}
                </span>
                <button
                  type="button"
                  aria-label="Copy code"
                  onClick={handleCopy}
                  className="p-2 rounded-[6px] bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="py-6 text-xs text-slate-400">Generating pairing code...</div>
            )}

            {copied && <div className="text-xs text-emerald-300">Copied to clipboard</div>}
            {error && <div className="text-xs text-rose-400">{error}</div>}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDisconnect();
                  setMode('home');
                }}
                className="px-4 py-2 rounded-[7px] bg-white/10 hover:bg-white/15 text-xs font-medium transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={onCreateCode}
                className="px-4 py-2 rounded-[7px] bg-[#0067C0] hover:bg-[#005BA6] text-xs font-semibold text-white transition-colors"
              >
                New Code
              </button>
            </div>
          </motion.div>
        ) : mode === 'use' ? (
          <motion.form
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              onUseCode(codeInput);
            }}
            className="w-full max-w-sm rounded-[12px] bg-white/5 border border-white/10 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-sky-300" />
                <span className="text-sm font-semibold">Use Code</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Laptop className="w-3.5 h-3.5" />
                <span>{isLaptop ? 'Laptop detected' : 'Laptop required'}</span>
              </span>
            </div>

            {!isLaptop && (
              <div className="p-3 rounded-[8px] bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
                Use Code can only be used on a laptop or desktop computer.
              </div>
            )}

            <input
              type="text"
              autoFocus
              aria-label="Enter pairing code"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Enter 6-digit code..."
              className="w-full px-4 py-2.5 rounded-[8px] bg-black/40 border border-white/15 text-center text-xl font-mono tracking-[0.2em] text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
            />

            {error && <div className="text-xs text-rose-400 font-medium">{error}</div>}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMode('home')}
                className="px-4 py-2 rounded-[7px] bg-white/10 hover:bg-white/15 text-xs font-medium transition-colors"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={!isLaptop}
                className="px-5 py-2 rounded-[7px] bg-[#0067C0] hover:bg-[#005BA6] disabled:opacity-45 text-xs font-semibold text-white transition-colors"
              >
                Connect Laptop
              </button>
            </div>
          </motion.form>
        ) : (
          <div className="w-full max-w-md grid grid-cols-1 sm:grid-cols-2 gap-4">
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => {
                setMode('create');
                onCreateCode();
              }}
              className="p-6 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-left space-y-3 transition-colors"
            >
              <div className="w-10 h-10 rounded-[8px] bg-sky-500/20 text-sky-300 flex items-center justify-center">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">Create Code</div>
                <p className="text-xs text-slate-400 mt-1">
                  Generate a pairing code to link and control a second laptop.
                </p>
              </div>
            </motion.button>

            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => setMode('use')}
              className="p-6 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-left space-y-3 transition-colors"
            >
              <div className="w-10 h-10 rounded-[8px] bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold">Use Code</div>
                <p className="text-xs text-slate-400 mt-1">
                  Enter a code from the first device (laptop required).
                </p>
              </div>
            </motion.button>
          </div>
        )}
      </div>
    </div>
  );
};
