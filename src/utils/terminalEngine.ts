import type { AppId, StoreAppId, UserProfile, UvProxyConfig } from '../types/os';

export interface TerminalContext {
  profile: UserProfile;
  proxyConfig: UvProxyConfig;
  installedApps: StoreAppId[];
}

export interface TerminalResult {
  lines: string[];
  clear?: boolean;
  launchApp?: AppId;
}

const LAUNCHABLE_MAP: Record<string, AppId> = {
  edge: 'edge',
  store: 'store',
  settings: 'settings',
  explorer: 'explorer',
  calculator: 'calculator',
  calc: 'calculator',
  notepad: 'notepad',
  camera: 'camera',
  classblox: 'classblox',
  yt: 'yt',
  paint: 'paint',
  clock: 'clock',
  minesweeper: 'minesweeper',
  weather: 'weather',
  obs: 'obs',
  streamloader: 'streamloader',
  snake: 'snake',
  tictactoe: 'tictactoe',
  piano: 'piano',
  music: 'music',
  todo: 'todo',
  calendar: 'calendar',
  minecraft: 'minecraft',
  mystery: 'mystery',
};

export function executeTerminalCommand(
  rawInput: string,
  ctx: TerminalContext,
): TerminalResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { lines: [] };

  const [cmdRaw, ...args] = trimmed.split(/\s+/);
  const cmd = cmdRaw.toLowerCase();
  const fullName = `${ctx.profile.firstName} ${ctx.profile.lastName}`.trim() || 'Guest';

  switch (cmd) {
    case 'cls':
    case 'clear':
      return { lines: [], clear: true };

    case 'help':
      return {
        lines: [
          'Available Windows Terminal commands:',
          '  help           Show this command reference',
          '  whoami         Display current Windows user profile',
          '  ipconfig       Inspect Wi-Fi adapter (0250-WIFI policy)',
          '  uv             Show Ultraviolet proxy.json configuration',
          '  dir            List user home & installed Store apps',
          '  ver            Display Windows 11 build information',
          '  open <app>     Launch app (edge, store, settings, calculator, notepad, classblox, minecraft, yt)',
          '  echo <text>    Print text output',
          '  cls            Clear terminal screen',
        ],
      };

    case 'whoami':
      return {
        lines: [`win11-web\\${fullName.toLowerCase().replace(/\s+/g, '.')}`, `Display Name: ${fullName}`],
      };

    case 'ver':
      return {
        lines: ['Microsoft Windows [Version 10.0.22631.4460] · Windows 11 Pro Web'],
      };

    case 'ipconfig':
      return {
        lines: [
          'Wireless LAN adapter Wi-Fi:',
          '   SSID . . . . . . . . . . . : 0250-WIFI',
          '   Policy Status. . . . . . . : Managed (Administrator Locked)',
          '   IPv4 Address . . . . . . . : 10.250.14.88',
          '   Tunnel . . . . . . . . . . : Ultraviolet Proxy Active',
        ],
      };

    case 'uv':
      return {
        lines: [
          'Ultraviolet proxy.json:',
          `   Enabled      : ${ctx.proxyConfig.enabled}`,
          `   Codec        : ${ctx.proxyConfig.codec}`,
          `   Prefix       : ${ctx.proxyConfig.prefix}`,
          `   Frame Strip  : ${ctx.proxyConfig.stripFrameHeaders}`,
        ],
      };

    case 'dir':
    case 'ls':
      return {
        lines: [
          ` Directory of C:\\Users\\${ctx.profile.firstName || 'Guest'}`,
          '  <DIR>   Desktop',
          '  <DIR>   Documents\\Ultraviolet (proxy.json)',
          '  <DIR>   Downloads',
          '  <DIR>   Pictures',
          `  Apps    ${ctx.installedApps.length > 0 ? ctx.installedApps.join(', ') : '(None installed yet — open Store)'}`,
        ],
      };

    case 'echo':
      return { lines: [args.join(' ')] };

    case 'date':
      return { lines: [new Date().toString()] };

    case 'open': {
      const target = (args[0] || '').toLowerCase();
      const mapped = LAUNCHABLE_MAP[target];
      if (!mapped) {
        return {
          lines: [
            `Unknown app "${args[0] || ''}". Try: edge, store, settings, explorer, calculator, notepad, camera, classblox, minecraft, yt.`,
          ],
        };
      }
      if (
        (mapped === 'classblox' || mapped === 'yt' || mapped === 'minecraft') &&
        !ctx.installedApps.includes(mapped)
      ) {
        return {
          lines: [`${mapped} is not installed yet. Open Microsoft Store to install it first.`],
        };
      }
      return {
        lines: [`Launching ${mapped}...`],
        launchApp: mapped,
      };
    }

    default:
      return {
        lines: [
          `'${cmdRaw}' is not recognized as an internal or external command.`,
          'Type "help" to see supported commands.',
        ],
      };
  }
}
