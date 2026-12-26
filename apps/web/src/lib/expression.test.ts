import { describe, expect, it } from 'vitest';
import { formatNumber, parseExpression } from './expression';

describe('parseExpression', () => {
  it.each([
    ['0.2', 0.2], ['.5', 0.5], ['1/3', 1 / 3], [' 2 / 9 ', 2 / 9], ['1 - 1/4', 0.75], ['(2+1)/8', 0.375],
    ['2*3+4', 10], ['12/3/2', 2], ['25%', 0.25], ['-45', -45], ['--2', 2], ['1−0.5', 0.5], ['2 × 3', 6],
  ])('%s', (text, value) => expect(parseExpression(text)).toBeCloseTo(value, 12));

  it.each(['', ' ', 'abc', '1/', '/2', '1/0', '(1', '1)', '1 2', '1..2', '2(3)', 'Infinity', '1e3', '('.repeat(99)])(
    'refuses "%s"',
    (text) => expect(parseExpression(text)).toBeNull(),
  );
});

describe('formatNumber', () => {
  it.each([[0.2, '0.2'], [1 / 3, '1/3'], [5 / 9, '5/9'], [1, '1'], [0, '0'], [-45, '-45'], [0.123456, '0.123']])(
    '%d',
    (value, text) => expect(formatNumber(value)).toBe(text),
  );
});
