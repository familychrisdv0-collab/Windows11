export type CalcOperator = '+' | '-' | '*' | '/';

export interface CalcState {
  display: string;
  expression: string;
  accumulator: number | null;
  pendingOperator: CalcOperator | null;
  overwriteDisplay: boolean;
  history: Array<{ expr: string; result: string }>;
}

export const INITIAL_CALC_STATE: CalcState = {
  display: '0',
  expression: '',
  accumulator: null,
  pendingOperator: null,
  overwriteDisplay: true,
  history: [],
};

const OP_SYMBOL: Record<CalcOperator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

function formatResult(num: number): string {
  if (!Number.isFinite(num)) return 'Cannot divide by zero';
  const rounded = Number(num.toPrecision(12));
  return String(rounded);
}

function applyOp(a: number, b: number, op: CalcOperator): number {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '/':
      return b === 0 ? NaN : a / b;
  }
}

export function calcInputDigit(state: CalcState, digit: string): CalcState {
  if (!/^[0-9]$/.test(digit)) return state;
  if (state.display === 'Cannot divide by zero') {
    return {
      ...INITIAL_CALC_STATE,
      display: digit,
      overwriteDisplay: false,
    };
  }
  if (state.overwriteDisplay || state.display === '0') {
    return {
      ...state,
      display: digit,
      overwriteDisplay: false,
    };
  }
  if (state.display.replace('-', '').length >= 14) return state;
  return {
    ...state,
    display: state.display + digit,
    overwriteDisplay: false,
  };
}

export function calcInputDecimal(state: CalcState): CalcState {
  if (state.display === 'Cannot divide by zero') {
    return {
      ...INITIAL_CALC_STATE,
      display: '0.',
      overwriteDisplay: false,
    };
  }
  if (state.overwriteDisplay) {
    return {
      ...state,
      display: '0.',
      overwriteDisplay: false,
    };
  }
  if (state.display.includes('.')) return state;
  return {
    ...state,
    display: state.display + '.',
  };
}

export function calcInputOperator(state: CalcState, op: CalcOperator): CalcState {
  const current = Number(state.display);
  if (Number.isNaN(current)) return INITIAL_CALC_STATE;

  if (state.accumulator !== null && state.pendingOperator && !state.overwriteDisplay) {
    const computed = applyOp(state.accumulator, current, state.pendingOperator);
    const formatted = formatResult(computed);
    if (formatted === 'Cannot divide by zero') {
      return {
        ...INITIAL_CALC_STATE,
        display: formatted,
        expression: `${state.accumulator} ${OP_SYMBOL[state.pendingOperator]} ${current} =`,
      };
    }
    return {
      ...state,
      display: formatted,
      accumulator: computed,
      pendingOperator: op,
      expression: `${formatted} ${OP_SYMBOL[op]}`,
      overwriteDisplay: true,
    };
  }

  return {
    ...state,
    accumulator: current,
    pendingOperator: op,
    expression: `${formatResult(current)} ${OP_SYMBOL[op]}`,
    overwriteDisplay: true,
  };
}

export function calcEvaluate(state: CalcState): CalcState {
  if (state.pendingOperator === null || state.accumulator === null) return state;
  const rhs = Number(state.display);
  if (Number.isNaN(rhs)) return INITIAL_CALC_STATE;

  const expr = `${formatResult(state.accumulator)} ${OP_SYMBOL[state.pendingOperator]} ${formatResult(rhs)} =`;
  const computed = applyOp(state.accumulator, rhs, state.pendingOperator);
  const formatted = formatResult(computed);

  return {
    display: formatted,
    expression: expr,
    accumulator: null,
    pendingOperator: null,
    overwriteDisplay: true,
    history:
      formatted === 'Cannot divide by zero'
        ? state.history
        : [{ expr, result: formatted }, ...state.history].slice(0, 12),
  };
}

export function calcBackspace(state: CalcState): CalcState {
  if (state.overwriteDisplay || state.display === 'Cannot divide by zero') {
    return { ...state, display: '0', overwriteDisplay: true };
  }
  if (state.display.length <= 1 || (state.display.length === 2 && state.display.startsWith('-'))) {
    return { ...state, display: '0', overwriteDisplay: true };
  }
  return { ...state, display: state.display.slice(0, -1) };
}

export function calcToggleSign(state: CalcState): CalcState {
  const num = Number(state.display);
  if (Number.isNaN(num) || num === 0) return state;
  return {
    ...state,
    display: formatResult(-num),
  };
}

export function calcPercent(state: CalcState): CalcState {
  const num = Number(state.display);
  if (Number.isNaN(num)) return state;
  const pct =
    state.accumulator !== null ? (state.accumulator * num) / 100 : num / 100;
  return {
    ...state,
    display: formatResult(pct),
    overwriteDisplay: false,
  };
}

export function calcClearEntry(state: CalcState): CalcState {
  return {
    ...state,
    display: '0',
    overwriteDisplay: true,
  };
}

export function calcClearAll(state: CalcState): CalcState {
  return {
    ...INITIAL_CALC_STATE,
    history: state.history,
  };
}
