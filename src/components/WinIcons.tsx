import React from 'react';

const iconImg = (src: string, className: string) => (
  <img
    src={src}
    alt=""
    aria-hidden="true"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`${className} object-contain select-none pointer-events-none`}
  />
);

export const WindowsLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/windows11_logo.webp', className);

export const UserFolderIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) =>
  iconImg('/src/assets/images/icons/user.png', className);

export const RecycleBinIcon: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) =>
  iconImg('/src/assets/images/icons/bin0.png', className);

export const ExplorerLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/explorer.png', className);

export const StoreLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/store.png', className);

export const EdgeLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/edge.png', className);

export const SettingsLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/settings.png', className);

export const CalculatorLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/calculator.png', className);

export const NotepadLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/notepad.png', className);

export const TerminalLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/terminal.png', className);

export const CameraLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/camera.png', className);

export const WidgetTileIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/widget.png', className);

export const SearchFluentIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src="/src/assets/images/icons/search.png"
    alt=""
    aria-hidden="true"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`${className} object-contain select-none pointer-events-none dark:invert`}
  />
);

export const FluentFolderIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) =>
  iconImg('/src/assets/images/icons/folder.png', className);

export const ClassbloxLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="cbx-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#004E96" />
      </linearGradient>
      <linearGradient id="cbx-tile" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#DCEEFB" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="40" height="40" rx="10" fill="url(#cbx-bg)" />
    <g transform="rotate(-14 24 24)">
      <rect x="12" y="12" width="24" height="24" rx="4.5" fill="url(#cbx-tile)" />
      <rect x="20" y="20" width="8" height="8" rx="1.6" fill="#0067C0" />
    </g>
  </svg>
);

export const YtLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="yt-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FF3B30" />
        <stop offset="100%" stopColor="#C4161C" />
      </linearGradient>
    </defs>
    <rect x="4" y="9" width="40" height="30" rx="8.5" fill="url(#yt-bg)" />
    <polygon points="20,16.5 32.5,24 20,31.5" fill="#FFFFFF" />
  </svg>
);

export const PaintLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="paint-pal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="100%" stopColor="#0067C0" />
      </linearGradient>
    </defs>
    <path
      d="M24 5C13.5 5 5 13 5 23.2C5 30.8 10.6 35 16.4 35C19.5 35 21 37 21 39.2C21 41.6 22.8 43 25.5 43C35.2 43 43 34.4 43 24C43 13.5 34.5 5 24 5Z"
      fill="url(#paint-pal)"
    />
    <circle cx="15" cy="18" r="3.4" fill="#FDE047" />
    <circle cx="24" cy="13" r="3.4" fill="#FB7185" />
    <circle cx="33" cy="18" r="3.4" fill="#34D399" />
    <circle cx="33" cy="28" r="3.4" fill="#C084FC" />
  </svg>
);

export const ClockLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="clk-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="19" fill="url(#clk-bg)" />
    <circle cx="24" cy="24" r="15" fill="#F8FAFC" />
    <line x1="24" y1="24" x2="24" y2="14" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
    <line x1="24" y1="24" x2="31" y2="28" stroke="#0284C7" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="24" cy="24" r="2.2" fill="#0F172A" />
  </svg>
);

export const MinesweeperLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="5" y="5" width="38" height="38" rx="9" fill="#334155" />
    <circle cx="24" cy="24" r="10" fill="#0F172A" />
    <line x1="24" y1="9" x2="24" y2="39" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
    <line x1="9" y1="24" x2="39" y2="24" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
    <line x1="13.5" y1="13.5" x2="34.5" y2="34.5" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="34.5" y1="13.5" x2="13.5" y2="34.5" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="24" cy="24" r="7.5" fill="#1E293B" />
    <circle cx="21" cy="21" r="2.5" fill="#EF4444" />
  </svg>
);

export const WeatherLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="#0EA5E9" />
    <circle cx="30" cy="18" r="8" fill="#FDE047" />
    <path
      d="M15 34C11.7 34 9 31.3 9 28C9 25 11.2 22.5 14.1 22.1C15.3 18.6 18.6 16 22.5 16C27.2 16 31 19.6 31.4 24.2C34 24.6 36 26.8 36 29.5C36 32 34 34 31.5 34H15Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const ObsLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <circle cx="24" cy="24" r="20" fill="#18181B" stroke="#334155" strokeWidth="2" />
    <path d="M24 10 A14 14 0 0 1 36 31" fill="none" stroke="#F8FAFC" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M36 31 A14 14 0 0 1 12 31" fill="none" stroke="#38BDF8" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M12 31 A14 14 0 0 1 24 10" fill="none" stroke="#818CF8" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="24" cy="24" r="4" fill="#EF4444" />
  </svg>
);

export const StreamLoaderLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="st-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#9F1239" />
      </linearGradient>
    </defs>
    <rect x="4" y="6" width="40" height="36" rx="9" fill="url(#st-bg)" />
    <polygon points="19,16 33,24 19,32" fill="#FFFFFF" />
    <rect x="8" y="9" width="14" height="8" rx="3" fill="#0F172A" opacity="0.85" />
    <text x="15" y="15" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#FFFFFF" fontFamily="sans-serif">ST</text>
  </svg>
);

export const SnakeLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="#064E3B" />
    <rect x="11" y="26" width="8" height="8" rx="2" fill="#34D399" />
    <rect x="20" y="26" width="8" height="8" rx="2" fill="#34D399" />
    <rect x="20" y="17" width="8" height="8" rx="2" fill="#6EE7B7" />
    <circle cx="34" cy="18" r="4" fill="#F43F5E" />
  </svg>
);

export const TicTacToeLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="#312E81" />
    <line x1="19" y1="10" x2="19" y2="38" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="29" y1="10" x2="29" y2="38" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="10" y1="19" x2="38" y2="19" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
    <line x1="10" y1="29" x2="38" y2="29" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M11 11 L16 16 M16 11 L11 16" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="24" cy="24" r="3.2" fill="none" stroke="#FB7185" strokeWidth="2.5" />
  </svg>
);

export const PianoLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="4" y="8" width="40" height="32" rx="7" fill="#18181B" />
    <rect x="8" y="12" width="7" height="24" rx="2" fill="#FFFFFF" />
    <rect x="16" y="12" width="7" height="24" rx="2" fill="#FFFFFF" />
    <rect x="24" y="12" width="7" height="24" rx="2" fill="#38BDF8" />
    <rect x="32" y="12" width="7" height="24" rx="2" fill="#FFFFFF" />
    <rect x="13" y="12" width="4.5" height="14" rx="1.5" fill="#09090B" />
    <rect x="21" y="12" width="4.5" height="14" rx="1.5" fill="#09090B" />
    <rect x="29" y="12" width="4.5" height="14" rx="1.5" fill="#09090B" />
  </svg>
);

export const MusicLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="mus-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#9333EA" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="20" fill="url(#mus-bg)" />
    <path d="M20 31V16L33 13V28" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="17" cy="31" r="4" fill="#FFFFFF" />
    <circle cx="30" cy="28" r="4" fill="#FFFFFF" />
  </svg>
);

export const TodoLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="4" y="4" width="40" height="40" rx="10" fill="#1D4ED8" />
    <path d="M13 24 L21 32 L36 16" fill="none" stroke="#60CDFF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CalendarLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="6" y="8" width="36" height="34" rx="7" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
    <rect x="6" y="8" width="36" height="11" rx="7" fill="#0284C7" />
    <rect x="6" y="14" width="36" height="5" fill="#0284C7" />
    <rect x="13" y="24" width="6" height="5" rx="1.5" fill="#94A3B8" />
    <rect x="21" y="24" width="6" height="5" rx="1.5" fill="#0067C0" />
    <rect x="29" y="24" width="6" height="5" rx="1.5" fill="#94A3B8" />
    <rect x="13" y="32" width="6" height="5" rx="1.5" fill="#94A3B8" />
    <rect x="21" y="32" width="6" height="5" rx="1.5" fill="#94A3B8" />
  </svg>
);

export const MinecraftLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <rect x="6" y="6" width="36" height="36" rx="6" fill="#78350F" />
    <rect x="6" y="6" width="36" height="12" rx="4" fill="#22C55E" />
    <rect x="6" y="13" width="36" height="5" fill="#16A34A" />
    <rect x="11" y="16" width="6" height="6" fill="#16A34A" />
    <rect x="23" y="16" width="7" height="8" fill="#22C55E" />
    <rect x="33" y="16" width="5" height="5" fill="#15803D" />
    <rect x="12" y="27" width="6" height="6" fill="#92400E" />
    <rect x="27" y="29" width="7" height="6" fill="#92400E" />
    <rect x="18" y="33" width="6" height="5" fill="#57534E" />
  </svg>
);

export const MysteryLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" className={`${className} select-none`} aria-hidden="true">
    <defs>
      <linearGradient id="mys-ico" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#312E81" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="40" height="40" rx="10" fill="url(#mys-ico)" stroke="#60CDFF" strokeWidth="1.5" />
    <text
      x="24"
      y="29"
      textAnchor="middle"
      fontSize="15"
      fontWeight="800"
      fill="#F8FAFC"
      fontFamily="system-ui, sans-serif"
      letterSpacing="1"
    >
      ???
    </text>
  </svg>
);

export function getAppIcon(appId: string, className = 'w-6 h-6') {
  switch (appId) {
    case 'edge':
      return <EdgeLogoIcon className={className} />;
    case 'store':
      return <StoreLogoIcon className={className} />;
    case 'settings':
      return <SettingsLogoIcon className={className} />;
    case 'explorer':
      return <ExplorerLogoIcon className={className} />;
    case 'calculator':
      return <CalculatorLogoIcon className={className} />;
    case 'notepad':
      return <NotepadLogoIcon className={className} />;
    case 'terminal':
      return <TerminalLogoIcon className={className} />;
    case 'camera':
      return <CameraLogoIcon className={className} />;
    case 'classblox':
      return <ClassbloxLogoIcon className={className} />;
    case 'yt':
      return <YtLogoIcon className={className} />;
    case 'paint':
      return <PaintLogoIcon className={className} />;
    case 'clock':
      return <ClockLogoIcon className={className} />;
    case 'minesweeper':
      return <MinesweeperLogoIcon className={className} />;
    case 'weather':
      return <WeatherLogoIcon className={className} />;
    case 'obs':
      return <ObsLogoIcon className={className} />;
    case 'streamloader':
      return <StreamLoaderLogoIcon className={className} />;
    case 'snake':
      return <SnakeLogoIcon className={className} />;
    case 'tictactoe':
      return <TicTacToeLogoIcon className={className} />;
    case 'piano':
      return <PianoLogoIcon className={className} />;
    case 'music':
      return <MusicLogoIcon className={className} />;
    case 'todo':
      return <TodoLogoIcon className={className} />;
    case 'calendar':
      return <CalendarLogoIcon className={className} />;
    case 'minecraft':
      return <MinecraftLogoIcon className={className} />;
    case 'mystery':
      return <MysteryLogoIcon className={className} />;
    default:
      return <WindowsLogoIcon className={className} />;
  }
}
