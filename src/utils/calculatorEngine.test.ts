import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_CALC_STATE,
  calcBackspace,
  calcClearEntry,
  calcEvaluate,
  calcInputDecimal,
  calcInputDigit,
  calcInputOperator,
  calcPercent,
  calcToggleSign,
} from './calculatorEngine';

test('calculator computes basic multiplication', () => {
  let s = INITIAL_CALC_STATE;
  s = calcInputDigit(s, '7');
  s = calcInputOperator(s, '*');
  s = calcInputDigit(s, '8');
  s = calcEvaluate(s);
  assert.equal(s.display, '56');
  assert.equal(s.expression, '7 × 8 =');
  assert.equal(s.history.length, 1);
});

test('calculator handles chained decimal operations', () => {
  let s = INITIAL_CALC_STATE;
  s = calcInputDigit(s, '1');
  s = calcInputDecimal(s);
  s = calcInputDigit(s, '5');
  s = calcInputOperator(s, '+');
  s = calcInputDigit(s, '2');
  s = calcInputOperator(s, '*');
  assert.equal(s.display, '3.5');
  s = calcInputDigit(s, '4');
  s = calcEvaluate(s);
  assert.equal(s.display, '14');
});

test('calculator handles division by zero cleanly', () => {
  let s = INITIAL_CALC_STATE;
  s = calcInputDigit(s, '9');
  s = calcInputOperator(s, '/');
  s = calcInputDigit(s, '0');
  s = calcEvaluate(s);
  assert.equal(s.display, 'Cannot divide by zero');
});

test('calculator supports backspace, sign toggle, percent, and CE', () => {
  let s = calcInputDigit(INITIAL_CALC_STATE, '4');
  s = calcInputDigit(s, '2');
  s = calcBackspace(s);
  assert.equal(s.display, '4');
  s = calcToggleSign(s);
  assert.equal(s.display, '-4');
  s = calcPercent(s);
  assert.equal(s.display, '-0.04');
  s = calcClearEntry(s);
  assert.equal(s.display, '0');
});
