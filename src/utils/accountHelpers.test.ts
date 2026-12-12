import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_DESKTOP_STATE } from '../firebase/userStateService';
import {
  createAccountSlot,
  removeAccountSlot,
  switchToAccountSlot,
  syncActiveAccountIntoList,
} from './accountHelpers';

test('creating and switching accounts swaps profile, PIN, wallpaper, and font cleanly', () => {
  let state = { ...INITIAL_DESKTOP_STATE };
  state = {
    ...state,
    profile: { ...state.profile, firstName: 'Chris', lastName: 'V' },
    fontFamily: 'poppins',
  };
  state = syncActiveAccountIntoList(state);

  const stephan = createAccountSlot({
    firstName: 'Stephan',
    lastName: 'M',
    pinCode: '4321',
    theme: 'dark',
    wallpaper: 'midnight-aurora',
    fontFamily: 'grotesk',
    installedApps: ['minesweeper'],
  });
  state = {
    ...state,
    accounts: [...state.accounts, stephan],
  };

  const switched = switchToAccountSlot(state, stephan.id);
  assert.equal(switched.profile.firstName, 'Stephan');
  assert.equal(switched.pinEnabled, true);
  assert.equal(switched.pinCode, '4321');
  assert.equal(switched.wallpaper, 'midnight-aurora');
  assert.equal(switched.fontFamily, 'grotesk');
  assert.deepEqual(switched.installedApps, ['minesweeper']);

  const backToChris = switchToAccountSlot(switched, state.activeAccountId);
  assert.equal(backToChris.profile.firstName, 'Chris');
  assert.equal(backToChris.fontFamily, 'poppins');
  assert.equal(backToChris.pinEnabled, false);
});

test('removeAccountSlot prevents deleting the last remaining account', () => {
  const single = INITIAL_DESKTOP_STATE;
  const res = removeAccountSlot(single, single.activeAccountId);
  assert.equal(res.accounts.length, 1);
});
