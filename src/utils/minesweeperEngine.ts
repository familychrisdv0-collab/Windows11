export interface MineCell {
  row: number;
  col: number;
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

export type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

export function createEmptyBoard(rows: number, cols: number): MineCell[][] {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) => ({
      row,
      col,
      isMine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    })),
  );
}

export function populateMines(
  board: MineCell[][],
  mineCount: number,
  safeRow: number,
  safeCol: number,
  rng: () => number = Math.random,
): MineCell[][] {
  const rows = board.length;
  const cols = board[0]?.length || 0;
  const next = board.map((r) => r.map((c) => ({ ...c })));

  const candidates: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1) continue;
      candidates.push([r, c]);
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const limit = Math.min(mineCount, candidates.length);
  for (let i = 0; i < limit; i++) {
    const [r, c] = candidates[i];
    next[r][c].isMine = true;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].isMine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc].isMine) {
            count++;
          }
        }
      }
      next[r][c].adjacent = count;
    }
  }

  return next;
}

export function revealCell(
  board: MineCell[][],
  row: number,
  col: number,
): { board: MineCell[][]; status: 'playing' | 'won' | 'lost' } {
  const rows = board.length;
  const cols = board[0]?.length || 0;
  const next = board.map((r) => r.map((c) => ({ ...c })));
  const target = next[row]?.[col];

  if (!target || target.revealed || target.flagged) {
    return { board: next, status: checkWon(next) ? 'won' : 'playing' };
  }

  if (target.isMine) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (next[r][c].isMine) next[r][c].revealed = true;
      }
    }
    return { board: next, status: 'lost' };
  }

  const queue: Array<[number, number]> = [[row, col]];
  while (queue.length > 0) {
    const [cr, cc] = queue.shift()!;
    const cell = next[cr][cc];
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (
            nr >= 0 &&
            nr < rows &&
            nc >= 0 &&
            nc < cols &&
            !next[nr][nc].revealed &&
            !next[nr][nc].isMine
          ) {
            queue.push([nr, nc]);
          }
        }
      }
    }
  }

  return { board: next, status: checkWon(next) ? 'won' : 'playing' };
}

export function toggleFlagCell(board: MineCell[][], row: number, col: number): MineCell[][] {
  return board.map((r, ri) =>
    r.map((c, ci) =>
      ri === row && ci === col && !c.revealed ? { ...c, flagged: !c.flagged } : c,
    ),
  );
}

export function checkWon(board: MineCell[][]): boolean {
  for (const row of board) {
    for (const cell of row) {
      if (!cell.isMine && !cell.revealed) return false;
    }
  }
  return true;
}
