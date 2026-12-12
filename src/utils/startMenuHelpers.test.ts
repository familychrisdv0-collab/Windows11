import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAllAppsSections,
  buildRecommendedItems,
  searchStartMenu,
} from './startMenuHelpers';

test('buildAllAppsSections places installed apps in Recently added and sorts A-Z', () => {
  const res = buildAllAppsSections(['classblox', 'yt']);
  assert.deepEqual(
    res.recentlyAdded.map((a) => a.id),
    ['classblox', 'yt'],
  );
  const letters = res.alphabetical.map((g) => g.letter);
  assert.ok(letters.includes('C'));
  assert.ok(letters.includes('M'));
  assert.ok(letters.includes('N'));
  assert.ok(letters.includes('Y'));
});

test('buildRecommendedItems prioritizes recently added Store apps and includes Notepad', () => {
  const items = buildRecommendedItems(['classblox', 'yt'], ['edge', 'calculator']);
  assert.equal(items[0].appId, 'yt');
  assert.equal(items[0].subtitle, 'Recently added');
  assert.equal(items[1].appId, 'classblox');
  assert.ok(items.some((i) => i.appId === 'notepad' && i.title === 'Untitled.txt'));
  assert.ok(items.some((i) => i.title === 'proxy.json'));
});

test('searchStartMenu finds notes, wifi, and installed apps', () => {
  const notes = searchStartMenu('note', ['classblox']);
  assert.ok(notes.apps.some((a) => a.id === 'notepad'));

  const cbx = searchStartMenu('class', ['classblox']);
  assert.ok(cbx.apps.some((a) => a.id === 'classblox'));

  const wifi = searchStartMenu('0250', []);
  assert.ok(wifi.settingsAndFiles.some((s) => s.section === 'network'));
});
