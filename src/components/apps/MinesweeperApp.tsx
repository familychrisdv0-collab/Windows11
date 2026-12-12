import React, { useEffect, useState } from 'react';
import { Flag, RotateCcw } from 'lucide-react';
import {
  createEmptyBoard,
  populateMines,
  revealCell,
  toggleFlagCell,
  type GameStatus,
  type MineCell,
} from '../../utils/minesweeperEngine';

const DIFFICULTIES = {
  beginner: { label: '9×9', rows: 9, cols: 9, mines: 10 },
  intermediate: { label: '12×12', rows: 12, cols: 12, mines: 22 },
};

const NUM_COLORS: Record<number, string> = {
  1: 'text-blue-600 dark:text-blue-400',
  2: 'text-emerald-600 dark:text-emerald-400',
  3: 'text-red-600 dark:text-red-400',
  4: 'text-indigo-700 dark:text-indigo-300',
  5: 'text-amber-700 dark:text-amber-400',
  6: 'text-teal-600 dark:text-teal-400',
};

export const MinesweeperApp: React.FC = () => {
  const [diff, setDiff] = useState<'beginner' | 'intermediate'>('beginner');
  const spec = DIFFICULTIES[diff];

  const [board, setBoard] = useState<MineCell[][]>(() =>
    createEmptyBoard(spec.rows, spec.cols),
  );
  const [status, setStatus] = useState<GameStatus>('ready');
  const [flagMode, setFlagMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => setElapsed((t) => Math.min(999, t + 1)), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const resetGame = (nextDiff: 'beginner' | 'intermediate' = diff) => {
    const d = DIFFICULTIES[nextDiff];
    setDiff(nextDiff);
    setBoard(createEmptyBoard(d.rows, d.cols));
    setStatus('ready');
    setElapsed(0);
  };

  const flagsPlaced = board.flat().filter((c) => c.flagged).length;
  const minesLeft = Math.max(0, spec.mines - flagsPlaced);

  const handleCellClick = (r: number, c: number) => {
    if (status === 'won' || status === 'lost') return;
    if (flagMode) {
      setBoard((prev) => toggleFlagCell(prev, r, c));
      return;
    }

    let working = board;
    if (status === 'ready') {
      working = populateMines(board, spec.mines, r, c);
    }
    const res = revealCell(working, r, c);
    setBoard(res.board);
    setStatus(res.status);
  };

  const handleRightClick = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status === 'won' || status === 'lost') return;
    setBoard((prev) => toggleFlagCell(prev, r, c));
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F1F5F9] dark:bg-[#1C1F26] text-slate-900 dark:text-slate-100 p-4 overflow-auto">
      <div className="max-w-xl mx-auto w-full space-y-4">
        {/* Top Bar */}
        <div className="p-3 rounded-[10px] bg-white dark:bg-[#262B35] border border-black/5 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 tabular-nums">
            <span className="px-2.5 py-1 rounded bg-slate-900 text-red-400 font-mono font-bold">
              {String(minesLeft).padStart(3, '0')}
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-900 text-sky-400 font-mono font-bold">
              {String(elapsed).padStart(3, '0')}s
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {(['beginner', 'intermediate'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => resetGame(k)}
                className={`px-2.5 py-1 rounded-[5px] font-medium transition-colors ${
                  diff === k
                    ? 'bg-[#0067C0] text-white'
                    : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15'
                }`}
              >
                {DIFFICULTIES[k].label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setFlagMode((v) => !v)}
              className={`px-2.5 py-1 rounded-[5px] font-medium flex items-center gap-1 transition-colors ${
                flagMode
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Flag</span>
            </button>

            <button
              type="button"
              onClick={() => resetGame(diff)}
              aria-label="Restart Minesweeper"
              className="p-1.5 rounded-[5px] bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(status === 'won' || status === 'lost') && (
          <div
            role="status"
            className={`px-4 py-2.5 rounded-[8px] text-xs font-semibold flex items-center justify-between ${
              status === 'won'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30'
            }`}
          >
            <span>
              {status === 'won'
                ? `Cleared all safe squares in ${elapsed}s!`
                : 'Boom! Hit a mine. Try again.'}
            </span>
            <button
              type="button"
              onClick={() => resetGame(diff)}
              className="px-3 py-1 rounded bg-white/80 dark:bg-black/30 text-slate-900 dark:text-white"
            >
              Play again
            </button>
          </div>
        )}

        {/* Board */}
        <div className="flex justify-center">
          <div
            className="grid gap-1 p-2.5 rounded-[10px] bg-white dark:bg-[#262B35] border border-black/10 dark:border-white/10 shadow-sm"
            style={{ gridTemplateColumns: `repeat(${spec.cols}, minmax(0, 1fr))` }}
          >
            {board.map((row) =>
              row.map((cell) => (
                <button
                  key={`${cell.row}-${cell.col}`}
                  type="button"
                  onClick={() => handleCellClick(cell.row, cell.col)}
                  onContextMenu={(e) => handleRightClick(e, cell.row, cell.col)}
                  aria-label={`Row ${cell.row + 1} Col ${cell.col + 1}`}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-[4px] text-xs font-bold flex items-center justify-center transition-all ${
                    cell.revealed
                      ? cell.isMine
                        ? 'bg-red-500 text-white'
                        : 'bg-slate-100 dark:bg-[#1B1F27] border border-black/5 dark:border-white/5'
                      : 'bg-slate-300/90 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 active:scale-95 shadow-2xs'
                  } ${cell.revealed && !cell.isMine ? NUM_COLORS[cell.adjacent] || '' : ''}`}
                >
                  {cell.revealed
                    ? cell.isMine
                      ? '💣'
                      : cell.adjacent > 0
                        ? cell.adjacent
                        : ''
                    : cell.flagged
                      ? '🚩'
                      : ''}
                </button>
              )),
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
