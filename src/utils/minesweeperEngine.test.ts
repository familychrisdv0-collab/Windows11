import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyBoard,
  populateMines,
  revealCell,
  toggleFlagCell,
} from './minesweeperEngine';

test('populateMines keeps safe 3x3 zone around first click clear of mines', () => {
  const empty = createEmptyBoard(9, 9);
  const populated = populateMines(empty, 10, 4, 4);

  let totalMines = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (populated[r][c].isMine) {
        totalMines++;
        assert.ok(Math.abs(r - 4) > 1 || Math.abs(c - 4) > 1);
      }
    }
  }
  assert.equal(totalMines, 10);
});

test('revealCell flood-fills empty neighbors and detects win', () => {
  const board = createEmptyBoard(3, 3);
  board[0][0].isMine = true;
  board[0][1].adjacent = 1;
  board[1][0].adjacent = 1;
  board[1][1].adjacent = 1;

  const flagged = toggleFlagCell(board, 0, 0);
  assert.equal(flagged[0][0].flagged, true);

  const res = revealCell(flagged, 2, 2);
  assert.equal(res.status, 'won');
});

test('revealCell reveals all mines on mine detonation', () => {
  const board = createEmptyBoard(3, 3);
  board[0][0].isMine = true;
  board[2][2].isMine = true;

  const res = revealCell(board, 0, 0);
  assert.equal(res.status, 'lost');
  assert.equal(res.board[2][2].revealed, true);
});
