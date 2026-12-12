import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyKeystrokeToValue,
  detectLaptopDevice,
  hasTabEnterTwoChord,
  MYSTERY_STORE_PIN,
  normalizeChordKey,
  normalizePairingCode,
} from './mysteryLinkHelpers.ts';

test('MYSTERY_STORE_PIN is 2117', () => {
  assert.equal(MYSTERY_STORE_PIN, '2117');
});

test('normalizePairingCode strips spaces/dashes and uppercases', () => {
  assert.equal(normalizePairingCode(' 482-915 '), '482915');
  assert.equal(normalizePairingCode('ab12-cd'), 'AB12CD');
});

test('detectLaptopDevice allows desktop/laptop browsers and rejects phones/tablets', () => {
  assert.equal(
    detectLaptopDevice({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0',
      innerWidth: 1366,
      maxTouchPoints: 0,
    }),
    true,
  );
  assert.equal(
    detectLaptopDevice({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
      innerWidth: 390,
      maxTouchPoints: 5,
    }),
    false,
  );
  assert.equal(
    detectLaptopDevice({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      innerWidth: 1024,
      maxTouchPoints: 5,
    }),
    false,
  );
  assert.equal(
    detectLaptopDevice({
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      innerWidth: 600,
      maxTouchPoints: 0,
    }),
    false,
  );
});

test('hasTabEnterTwoChord detects Tab + Enter + 2 pressed together', () => {
  const keys = new Set<string>([
    normalizeChordKey('Tab', 'Tab'),
    normalizeChordKey('Enter', 'Enter'),
    normalizeChordKey('2', 'Digit2'),
  ]);
  assert.equal(hasTabEnterTwoChord(keys), true);
  keys.delete('2');
  assert.equal(hasTabEnterTwoChord(keys), false);
});

test('applyKeystrokeToValue appends characters and handles Backspace', () => {
  let text = '';
  text = applyKeystrokeToValue(text, 'h');
  text = applyKeystrokeToValue(text, 'i');
  text = applyKeystrokeToValue(text, '!');
  text = applyKeystrokeToValue(text, 'Backspace');
  assert.equal(text, 'hi');
});
