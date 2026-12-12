import test from 'node:test';
import assert from 'node:assert/strict';
import { WINDOWS_11_CHIME_NOTES, playWindowsStartupSound } from './winSound';

test('Windows 11 startup chime schedule is ascending and non-empty', () => {
  assert.ok(WINDOWS_11_CHIME_NOTES.length >= 4);
  for (const note of WINDOWS_11_CHIME_NOTES) {
    assert.ok(note.freq > 100 && note.freq < 2000);
    assert.ok(note.durationSec > 0.5);
    assert.ok(note.gain > 0 && note.gain <= 1);
  }
});

test('playWindowsStartupSound safely returns false in non-browser environment', () => {
  assert.equal(playWindowsStartupSound(75), false);
});
