import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type SpeedMode = 'chill' | 'standard' | 'turbo';

const GRID_SIZE = 18;
const BEST_SCORE_KEY = 'win11_snake_best_v1';

const SPEED_MS: Record<SpeedMode, number> = {
  chill: 155,
  standard: 110,
  turbo: 72,
};

const INITIAL_SNAKE: Point[] = [
  { x: 8, y: 9 },
  { x: 7, y: 9 },
  { x: 6, y: 9 },
];

function randomFood(occupied: Point[]): Point {
  const free: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupied.some((p) => p.x === x && p.y === y)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

function isOpposite(a: Direction, b: Direction): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

export const SnakeApp: React.FC = () => {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>(() => randomFood(INITIAL_SNAKE));
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>('standard');
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_SCORE_KEY) || '0');
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });

  const dirRef = useRef<Direction>('RIGHT');
  const pendingDirRef = useRef<Direction>('RIGHT');
  const foodRef = useRef<Point>(food);
  foodRef.current = food;

  const updateBest = useCallback((nextScore: number) => {
    setBestScore((prev) => {
      if (nextScore <= prev) return prev;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(nextScore));
      } catch {
        // ignore storage failures
      }
      return nextScore;
    });
  }, []);

  const resetGame = useCallback((autoStart = false) => {
    dirRef.current = 'RIGHT';
    pendingDirRef.current = 'RIGHT';
    const nextFood = randomFood(INITIAL_SNAKE);
    setSnake(INITIAL_SNAKE);
    setFood(nextFood);
    foodRef.current = nextFood;
    setScore(0);
    setGameOver(false);
    setRunning(autoStart);
  }, []);

  const queueDirection = useCallback(
    (nextDir: Direction) => {
      if (gameOver) return;
      if (!isOpposite(dirRef.current, nextDir)) {
        pendingDirRef.current = nextDir;
      }
      if (!running) setRunning(true);
    },
    [gameOver, running],
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        queueDirection('UP');
      } else if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        queueDirection('DOWN');
      } else if (key === 'arrowleft' || key === 'a') {
        e.preventDefault();
        queueDirection('LEFT');
      } else if (key === 'arrowright' || key === 'd') {
        e.preventDefault();
        queueDirection('RIGHT');
      } else if (key === ' ') {
        e.preventDefault();
        if (gameOver) {
          resetGame(true);
        } else {
          setRunning((r) => !r);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [gameOver, queueDirection, resetGame]);

  useEffect(() => {
    if (!running || gameOver) return;
    const timer = window.setInterval(() => {
      setSnake((prev) => {
        const nextDir = pendingDirRef.current;
        dirRef.current = nextDir;
        const head = prev[0];
        const nextHead: Point = {
          x: head.x + (nextDir === 'RIGHT' ? 1 : nextDir === 'LEFT' ? -1 : 0),
          y: head.y + (nextDir === 'DOWN' ? 1 : nextDir === 'UP' ? -1 : 0),
        };

        const outOfBounds =
          nextHead.x < 0 ||
          nextHead.y < 0 ||
          nextHead.x >= GRID_SIZE ||
          nextHead.y >= GRID_SIZE;
        const hitSelf = prev.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

        if (outOfBounds || hitSelf) {
          setRunning(false);
          setGameOver(true);
          return prev;
        }

        const ateFood = nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;
        const nextSnake = ateFood ? [nextHead, ...prev] : [nextHead, ...prev.slice(0, -1)];

        if (ateFood) {
          const newScore = (nextSnake.length - INITIAL_SNAKE.length) * 10;
          setScore(newScore);
          updateBest(newScore);
          const spawned = randomFood(nextSnake);
          foodRef.current = spawned;
          setFood(spawned);
        }
        return nextSnake;
      });
    }, SPEED_MS[speed]);

    return () => window.clearInterval(timer);
  }, [gameOver, running, speed, updateBest]);

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#0F172A] text-slate-100 select-none">
      {/* Top Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#162033] border-b border-white/10">
        <div className="flex items-center gap-4">
          <div className="text-xs font-semibold tracking-wide text-emerald-400">SNAKE ARCADE</div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-400">
              Score <strong className="text-white tabular-nums ml-1">{score}</strong>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Trophy className="w-3.5 h-3.5" />
              Best <strong className="tabular-nums">{bestScore}</strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {(['chill', 'standard', 'turbo'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSpeed(mode)}
              className={`px-2.5 py-1 rounded-[5px] text-[11px] font-medium capitalize transition-colors ${
                speed === mode
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              {mode}
            </button>
          ))}
          <button
            type="button"
            onClick={() => (gameOver ? resetGame(true) : setRunning((r) => !r))}
            className="ml-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-[5px] bg-[#0067C0] hover:bg-[#1975C8] text-xs font-medium text-white"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{gameOver ? 'Retry' : running ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetGame(false)}
            aria-label="Reset game"
            className="p-1.5 rounded-[5px] bg-white/5 hover:bg-white/10 text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Board & Controls */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row items-center justify-center gap-6 p-4 overflow-auto">
        <div className="relative p-2 rounded-[10px] bg-[#0B1220] border border-white/15 shadow-2xl">
          <div
            className="grid gap-[1px] bg-slate-800/40"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: 'min(360px, 68vw)',
              height: 'min(360px, 68vw)',
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
              const x = idx % GRID_SIZE;
              const y = Math.floor(idx / GRID_SIZE);
              const snakeIdx = snake.findIndex((p) => p.x === x && p.y === y);
              const isHead = snakeIdx === 0;
              const isBody = snakeIdx > 0;
              const isFood = food.x === x && food.y === y;
              return (
                <div
                  key={idx}
                  className={`rounded-[2px] transition-colors duration-75 ${
                    isHead
                      ? 'bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                      : isBody
                        ? 'bg-emerald-500/90'
                        : isFood
                          ? 'bg-rose-500 rounded-full scale-90 shadow-[0_0_8px_rgba(244,63,94,0.85)]'
                          : 'bg-[#0F172A]'
                  }`}
                />
              );
            })}
          </div>

          {gameOver && (
            <div className="absolute inset-0 rounded-[10px] bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4 text-center">
              <div className="text-lg font-bold text-rose-400">Game Over</div>
              <div className="text-xs text-slate-300 tabular-nums">
                Final Score: <strong className="text-white">{score}</strong>
              </div>
              <button
                type="button"
                onClick={() => resetGame(true)}
                className="px-4 py-1.5 rounded-[6px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold"
              >
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Touch/Mouse D-pad + Tips */}
        <div className="flex flex-col items-center gap-3">
          <div className="grid grid-cols-3 gap-1.5 w-32">
            <div />
            <button
              type="button"
              aria-label="Move Up"
              onClick={() => queueDirection('UP')}
              className="h-10 rounded-[6px] bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Move Left"
              onClick={() => queueDirection('LEFT')}
              className="h-10 rounded-[6px] bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Move Down"
              onClick={() => queueDirection('DOWN')}
              className="h-10 rounded-[6px] bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Move Right"
              onClick={() => queueDirection('RIGHT')}
              className="h-10 rounded-[6px] bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="text-[11px] text-slate-400 text-center max-w-[160px] leading-relaxed">
            Use Arrow keys or WASD to steer. Press Space to pause or restart.
          </div>
        </div>
      </div>
    </div>
  );
};
