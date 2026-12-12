import React, { useEffect, useState } from 'react';
import { Bot, RotateCcw, Users } from 'lucide-react';

type Cell = 'X' | 'O' | null;
type GameMode = 'unbeatable' | 'casual' | 'pvp';

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function findWinner(board: Cell[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

function minimax(board: Cell[], isMaximizing: boolean, depth: number): number {
  const { winner } = findWinner(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (winner === 'draw') return 0;

  let best = isMaximizing ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = isMaximizing ? 'O' : 'X';
    const score = minimax(board, !isMaximizing, depth + 1);
    board[i] = null;
    best = isMaximizing ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

function pickAiMove(board: Cell[], mode: GameMode): number {
  const empty = board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);
  if (empty.length === 0) return -1;

  if (mode === 'casual' && Math.random() < 0.55) {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  let bestScore = -Infinity;
  let bestMoves: number[] = [];
  const copy = [...board];
  for (const idx of empty) {
    copy[idx] = 'O';
    const score = minimax(copy, false, 0);
    copy[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

export const TicTacToeApp: React.FC = () => {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [mode, setMode] = useState<GameMode>('unbeatable');
  const [scores, setScores] = useState({ X: 0, draws: 0, O: 0 });
  const [scoredRound, setScoredRound] = useState(false);

  const { winner, line } = findWinner(board);

  useEffect(() => {
    if (winner && !scoredRound) {
      setScoredRound(true);
      setScores((prev) => ({
        ...prev,
        X: winner === 'X' ? prev.X + 1 : prev.X,
        O: winner === 'O' ? prev.O + 1 : prev.O,
        draws: winner === 'draw' ? prev.draws + 1 : prev.draws,
      }));
    }
  }, [winner, scoredRound]);

  useEffect(() => {
    if (mode === 'pvp' || winner || turn !== 'O') return;
    const timer = window.setTimeout(() => {
      const move = pickAiMove(board, mode);
      if (move === -1) return;
      setBoard((prev) => {
        if (prev[move] !== null) return prev;
        const next = [...prev];
        next[move] = 'O';
        return next;
      });
      setTurn('X');
    }, 260);
    return () => window.clearTimeout(timer);
  }, [board, mode, turn, winner]);

  const handleCellClick = (idx: number) => {
    if (winner || board[idx] !== null) return;
    if (mode !== 'pvp' && turn === 'O') return;

    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    setTurn(turn === 'X' ? 'O' : 'X');
  };

  const newRound = () => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setScoredRound(false);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F5F7FA] dark:bg-[#1E1E1E] text-slate-900 dark:text-slate-100 select-none">
      {/* Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-black/5 dark:border-white/10 bg-white/70 dark:bg-[#252525]">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'unbeatable' as const, label: 'Unbeatable AI', icon: <Bot className="w-3.5 h-3.5" /> },
            { id: 'casual' as const, label: 'Casual AI', icon: <Bot className="w-3.5 h-3.5" /> },
            { id: 'pvp' as const, label: '2 Players', icon: <Users className="w-3.5 h-3.5" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMode(item.id);
                newRound();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors ${
                mode === item.id
                  ? 'bg-[#0067C0] text-white'
                  : 'bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={newRound}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-xs font-medium"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Round</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-5 p-4 overflow-auto">
        <div className="grid grid-cols-3 gap-3 w-full max-w-[330px]">
          <div className="p-2.5 rounded-[8px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/10 text-center">
            <div className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold">Player X</div>
            <div className="text-lg font-bold tabular-nums">{scores.X}</div>
          </div>
          <div className="p-2.5 rounded-[8px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/10 text-center">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">Draws</div>
            <div className="text-lg font-bold tabular-nums">{scores.draws}</div>
          </div>
          <div className="p-2.5 rounded-[8px] bg-white dark:bg-[#2B2B2B] border border-black/5 dark:border-white/10 text-center">
            <div className="text-[11px] text-rose-500 font-semibold">
              {mode === 'pvp' ? 'Player O' : 'CPU (O)'}
            </div>
            <div className="text-lg font-bold tabular-nums">{scores.O}</div>
          </div>
        </div>

        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {winner === 'draw'
            ? 'Round ended in a draw.'
            : winner
              ? `${winner === 'X' ? 'Player X' : mode === 'pvp' ? 'Player O' : 'CPU (O)'} wins!`
              : `${turn === 'X' ? 'Player X' : mode === 'pvp' ? 'Player O' : 'CPU (O)'}'s turn`}
        </div>

        <div className="grid grid-cols-3 gap-2.5 p-3 rounded-[12px] bg-white/80 dark:bg-[#252525] border border-black/10 dark:border-white/10 shadow-sm">
          {board.map((cell, idx) => {
            const isWinCell = line?.includes(idx) ?? false;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Square ${idx + 1}${cell ? ` ${cell}` : ''}`}
                onClick={() => handleCellClick(idx)}
                className={`w-22 h-22 sm:w-24 sm:h-24 rounded-[8px] text-3xl font-bold flex items-center justify-center transition-colors border ${
                  isWinCell
                    ? 'bg-emerald-500/20 border-emerald-500'
                    : 'bg-[#F8FAFC] dark:bg-[#1E1E1E] border-black/10 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <span
                  className={
                    cell === 'X'
                      ? 'text-[#0067C0] dark:text-[#60CDFF]'
                      : cell === 'O'
                        ? 'text-rose-500'
                        : ''
                  }
                >
                  {cell}
                </span>
              </button>
            );
          })}
        </div>

        {winner && (
          <button
            type="button"
            onClick={newRound}
            className="px-4 py-1.5 rounded-[6px] bg-[#0067C0] hover:bg-[#1975C8] text-white text-xs font-semibold"
          >
            Play Next Round
          </button>
        )}
      </div>
    </div>
  );
};
