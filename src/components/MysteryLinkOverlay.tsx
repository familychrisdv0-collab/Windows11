import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Keyboard, MousePointer2, Send } from 'lucide-react';
import type { BigPopupState, RemoteCursorState } from '../hooks/useMysteryLink';

interface MysteryLinkOverlayProps {
  linked: boolean;
  remoteCursor: RemoteCursorState;
  remoteCursorSentActive: boolean;
  pointerLocked: boolean;
  remoteKeyboardSentActive: boolean;
  incomingKeyboardActive: boolean;
  incomingTypingHudText: string | null;
  commandBarOpen: boolean;
  commandBarText: string;
  bigPopup: BigPopupState | null;
  onChangeCommandBarText: (val: string) => void;
  onSubmitCommandBar: (textOverride?: string) => void;
  onCloseCommandBar: () => void;
  onDismissPopup: () => void;
  onRequestSteerLock: () => void;
}

export const MysteryLinkOverlay: React.FC<MysteryLinkOverlayProps> = ({
  linked,
  remoteCursor,
  remoteCursorSentActive,
  pointerLocked,
  remoteKeyboardSentActive,
  incomingKeyboardActive,
  incomingTypingHudText,
  commandBarOpen,
  commandBarText,
  bigPopup,
  onChangeCommandBarText,
  onSubmitCommandBar,
  onCloseCommandBar,
  onDismissPopup,
  onRequestSteerLock,
}) => {
  if (!linked) return null;

  return (
    <>
      {/* Top-edge indicator on Device 1 when cursor has moved up onto Device 2 */}
      <AnimatePresence>
        {remoteCursorSentActive && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            onClick={onRequestSteerLock}
            className="fixed top-1 left-1/2 -translate-x-1/2 z-[985] px-3.5 py-1 rounded-full bg-slate-900/90 text-sky-200 border border-sky-400/40 shadow-lg text-[11px] font-medium flex items-center gap-2 backdrop-blur"
          >
            <MousePointer2 className="w-3.5 h-3.5 text-sky-400" />
            <span>
              {pointerLocked
                ? 'Steering mouse on linked laptop (move down or Esc to return)'
                : 'Mouse active on linked laptop — click here to steer freely or move down to return'}
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Remote mouse pointer rendered on Device 2 */}
      {remoteCursor.active && (
        <div
          aria-label="Linked remote mouse cursor"
          className="fixed z-[999] pointer-events-none transition-[left,top] duration-[16ms] ease-linear"
          style={{
            left: `${remoteCursor.xPct * 100}%`,
            top: `${remoteCursor.yPct * 100}%`,
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            className="drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)]"
            aria-hidden="true"
          >
            <path
              d="M4 2L20 11.5L12.5 13.5L9.5 21L4 2Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Remote typing indicator badge */}
      <AnimatePresence>
        {(remoteKeyboardSentActive || incomingKeyboardActive) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed top-3 right-3 z-[982] px-3 py-1.5 rounded-[8px] bg-slate-900/90 text-white border border-indigo-400/40 shadow-xl text-xs font-medium flex items-center gap-2 backdrop-blur pointer-events-none"
          >
            <Keyboard className="w-3.5 h-3.5 text-indigo-300" />
            <span>
              {remoteKeyboardSentActive
                ? 'Typing redirected to linked laptop (Tab+Enter+2 or Esc to return)'
                : 'Receiving live keyboard input from linked device'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fallback live typing HUD if Device 2 has no text input open */}
      <AnimatePresence>
        {incomingTypingHudText !== null && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[983] min-w-[280px] max-w-lg px-5 py-3 rounded-[10px] bg-slate-950/90 text-white border border-sky-400/40 shadow-2xl backdrop-blur-xl"
          >
            <div className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold mb-1">
              Remote Typing
            </div>
            <div className="text-base font-medium break-words">
              {incomingTypingHudText || <span className="text-slate-400">Waiting for keystrokes...</span>}
              <span className="inline-block w-0.5 h-4 bg-sky-400 ml-0.5 align-middle animate-pulse" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ctrl+2 bottom command bar */}
      <AnimatePresence>
        {commandBarOpen && (
          <motion.form
            role="dialog"
            aria-label="Send big popup message"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            onSubmit={(e) => {
              e.preventDefault();
              const inputEl = e.currentTarget.querySelector('input');
              onSubmitCommandBar(inputEl?.value);
            }}
            className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[988] w-[min(92vw,500px)] p-2 rounded-[12px] bg-slate-950/92 border border-white/15 shadow-2xl backdrop-blur-xl flex items-center gap-2"
          >
            <input
              type="text"
              autoFocus
              data-mystery-bar="true"
              aria-label="Message for linked device"
              value={commandBarText}
              onChange={(e) => onChangeCommandBarText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  onCloseCommandBar();
                }
              }}
              placeholder="Type message & press Enter to pop up big..."
              className="flex-1 px-3.5 py-2 rounded-[8px] bg-white/10 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="px-3.5 py-2 rounded-[8px] bg-[#0067C0] hover:bg-[#005BA6] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Big centered message popup on Device 2 */}
      <AnimatePresence>
        {bigPopup && (
          <motion.div
            key={bigPopup.id}
            role="alert"
            onClick={onDismissPopup}
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="fixed inset-0 z-[998] flex items-center justify-center p-6 pointer-events-auto bg-black/35 backdrop-blur-xs"
          >
            <div className="max-w-4xl w-full rounded-[24px] bg-slate-950/92 border border-white/20 shadow-[0_24px_80px_rgba(0,0,0,0.75)] px-8 py-12 text-center">
              <div className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tight text-white break-words leading-tight">
                {bigPopup.text}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
