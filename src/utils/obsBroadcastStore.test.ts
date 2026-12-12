import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createObsElement,
  DEFAULT_OBS_SCENES,
  findSceneByHotkey,
  normalizeHotkeyLabel,
} from './obsBroadcastStore';

test('findSceneByHotkey matches configured scene hotkey case-insensitively', () => {
  const customScenes = DEFAULT_OBS_SCENES.map((s, idx) =>
    idx === 1 ? { ...s, hotkey: 'q' } : s,
  );
  const found = findSceneByHotkey(customScenes, 'Q');
  assert.equal(found?.id, 'scene-main');
  assert.equal(findSceneByHotkey(customScenes, '9'), undefined);
});

test('normalizeHotkeyLabel uppercases single keys and handles Space', () => {
  assert.equal(normalizeHotkeyLabel('a'), 'A');
  assert.equal(normalizeHotkeyLabel(' '), 'Space');
  assert.equal(normalizeHotkeyLabel('F2'), 'F2');
});

test('createObsElement creates visible elements with bounded geometry and rich media/font defaults', () => {
  const cam = createObsElement('webcam');
  assert.equal(cam.kind, 'webcam');
  assert.equal(cam.visible, true);
  assert.ok(cam.widthPct > 0 && cam.heightPct > 0);

  const pic = createObsElement('image');
  assert.equal(pic.kind, 'image');
  assert.ok(pic.mediaUrl && pic.mediaUrl.length > 0);

  const vid = createObsElement('video');
  assert.equal(vid.kind, 'video');
  assert.equal(vid.videoLoop, true);

  const txt = createObsElement('text');
  assert.equal(txt.kind, 'text');
  assert.ok(txt.fontFamily && (txt.fontSizePx || 0) >= 12);
});
