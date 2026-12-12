import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_UV_PROXY_CONFIG } from './uvCodec';
import { executeTerminalCommand } from './terminalEngine';

const sampleCtx = {
  profile: { firstName: 'Alex', lastName: 'Rivera', avatarUrl: '' },
  proxyConfig: DEFAULT_UV_PROXY_CONFIG,
  installedApps: ['classblox' as const],
};

test('terminal whoami and ipconfig reflect profile and 0250-WIFI', () => {
  const who = executeTerminalCommand('whoami', sampleCtx);
  assert.ok(who.lines.some((l) => l.includes('Alex Rivera')));

  const ip = executeTerminalCommand('ipconfig', sampleCtx);
  assert.ok(ip.lines.some((l) => l.includes('0250-WIFI')));
  assert.ok(ip.lines.some((l) => l.includes('Administrator Locked')));
});

test('terminal open launches installed apps and blocks uninstalled store apps', () => {
  const openEdge = executeTerminalCommand('open edge', sampleCtx);
  assert.equal(openEdge.launchApp, 'edge');

  const openCbx = executeTerminalCommand('open classblox', sampleCtx);
  assert.equal(openCbx.launchApp, 'classblox');

  const openYt = executeTerminalCommand('open yt', sampleCtx);
  assert.equal(openYt.launchApp, undefined);
  assert.ok(openYt.lines[0].includes('Microsoft Store'));
});

test('terminal cls clears output', () => {
  const res = executeTerminalCommand('cls', sampleCtx);
  assert.equal(res.clear, true);
});

test('terminal defaults to Guest when profile name is unset', () => {
  const guestCtx = {
    ...sampleCtx,
    profile: { firstName: '', lastName: '', avatarUrl: '' },
  };
  const who = executeTerminalCommand('whoami', guestCtx);
  assert.ok(who.lines.some((l) => l.includes('Guest')));

  const dir = executeTerminalCommand('dir', guestCtx);
  assert.ok(dir.lines.some((l) => l.includes('C:\\Users\\Guest')));
});
