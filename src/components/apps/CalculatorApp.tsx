import React, { useEffect, useState } from 'react';
import { Delete, History } from 'lucide-react';
import {
  INITIAL_CALC_STATE,
  calcBackspace,
  calcClearAll,
  calcClearEntry,
  calcEvaluate,
  calcInputDecimal,
  calcInputDigit,
  calcInputOperator,
  calcPercent,
  calcToggleSign,
} from '../../utils/calculatorEngine';

export const CalculatorApp: React.FC = () => {
  const [calc, setCalc] = useState(INITIAL_CALC_STATE);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
      if (/^[0-9]$/.test(e.key)) {
        setCalc((s) => calcInputDigit(s, e.key));
      } else if (e.key === '.') {
        setCalc((s) => calcInputDecimal(s));
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
        const op = e.key;
        setCalc((s) => calcInputOperator(s, op));
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        setCalc((s) => calcEvaluate(s));
      } else if (e.key === 'Backspace') {
        setCalc((s) => calcBackspace(s));
      } else if (e.key === 'Escape') {
        setCalc((s) => calcClearAll(s));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const btnBase =
    'h-12 rounded-[5px] text-sm font-medium transition-colors flex items-center justify-center select-none active:scale-[0.97]';
  const btnNum =
    `${btnBase} bg-white dark:bg-[#3B3B3B] hover:bg-slate-50 dark:hover:bg-[#444444] border border-black/[0.06] dark:border-white/[0.06] text-slate-900 dark:text-white font-semibold text-base`;
  const btnFn =
    `${btnBase} bg-[#F9F9F9] dark:bg-[#323232] hover:bg-slate-200/70 dark:hover:bg-[#3C3C3C] border border-black/[0.06] dark:border-white/[0.06] text-slate-700 dark:text-slate-200`;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#F3F3F3] dark:bg-[#202020] text-slate-900 dark:text-slate-100 p-3 select-none">
      {/* Header mode row */}
      <div className="flex items-center justify-between px-1 pb-2">
        <span className="text-sm font-semibold tracking-tight">Standard</span>
        <button
          type="button"
          aria-label="Toggle calculation history"
          onClick={() => setShowHistory((v) => !v)}
          className={`p-1.5 rounded-[5px] transition-colors ${
            showHistory
              ? 'bg-black/10 dark:bg-white/15'
              : 'hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          <History className="w-4 h-4" />
        </button>
      </div>

      {/* Display */}
      <div className="px-2 py-3 text-right space-y-1">
        <div
          aria-label="Calculator expression"
          className="h-5 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate"
        >
          {calc.expression}
        </div>
        <div
          data-testid="calculator-display"
          className="text-4xl font-semibold tracking-tight tabular-nums truncate"
        >
          {calc.display}
        </div>
      </div>

      {showHistory ? (
        <div className="flex-1 min-h-0 overflow-y-auto rounded-[6px] bg-white/75 dark:bg-[#2A2A2A] border border-black/5 dark:border-white/10 p-3 space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">History</div>
          {calc.history.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              There&apos;s no history yet
            </div>
          ) : (
            calc.history.map((item, idx) => (
              <div
                key={`${item.expr}-${idx}`}
                className="text-right py-1.5 px-2 rounded hover:bg-black/5 dark:hover:bg-white/5"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.expr}
                </div>
                <div className="text-base font-semibold tabular-nums">{item.result}</div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-4 gap-1.5 pt-2">
          <button type="button" onClick={() => setCalc((s) => calcPercent(s))} className={btnFn}>
            %
          </button>
          <button type="button" onClick={() => setCalc((s) => calcClearEntry(s))} className={btnFn}>
            CE
          </button>
          <button type="button" onClick={() => setCalc((s) => calcClearAll(s))} className={btnFn}>
            C
          </button>
          <button
            type="button"
            aria-label="Backspace"
            onClick={() => setCalc((s) => calcBackspace(s))}
            className={btnFn}
          >
            <Delete className="w-4 h-4" />
          </button>

          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '7'))} className={btnNum}>
            7
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '8'))} className={btnNum}>
            8
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '9'))} className={btnNum}>
            9
          </button>
          <button
            type="button"
            aria-label="Divide"
            onClick={() => setCalc((s) => calcInputOperator(s, '/'))}
            className={btnFn}
          >
            ÷
          </button>

          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '4'))} className={btnNum}>
            4
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '5'))} className={btnNum}>
            5
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '6'))} className={btnNum}>
            6
          </button>
          <button
            type="button"
            aria-label="Multiply"
            onClick={() => setCalc((s) => calcInputOperator(s, '*'))}
            className={btnFn}
          >
            ×
          </button>

          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '1'))} className={btnNum}>
            1
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '2'))} className={btnNum}>
            2
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '3'))} className={btnNum}>
            3
          </button>
          <button
            type="button"
            aria-label="Subtract"
            onClick={() => setCalc((s) => calcInputOperator(s, '-'))}
            className={btnFn}
          >
            −
          </button>

          <button
            type="button"
            aria-label="Negate"
            onClick={() => setCalc((s) => calcToggleSign(s))}
            className={btnNum}
          >
            +/−
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDigit(s, '0'))} className={btnNum}>
            0
          </button>
          <button type="button" onClick={() => setCalc((s) => calcInputDecimal(s))} className={btnNum}>
            .
          </button>
          <button
            type="button"
            aria-label="Equals"
            onClick={() => setCalc((s) => calcEvaluate(s))}
            className={`${btnBase} bg-[#0067C0] hover:bg-[#005BA6] text-white font-semibold text-base`}
          >
            =
          </button>
        </div>
      )}
    </div>
  );
};
