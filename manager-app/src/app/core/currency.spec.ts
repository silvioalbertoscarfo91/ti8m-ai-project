import { describe, expect, it } from 'vitest';
import { formatChf } from './currency';

describe('formatChf', () => {
  it('formats whole and fractional cents as CHF X.YY', () => {
    expect(formatChf(2450)).toBe('CHF 24.50');
    expect(formatChf(900)).toBe('CHF 9.00');
    expect(formatChf(5)).toBe('CHF 0.05');
    expect(formatChf(0)).toBe('CHF 0.00');
  });

  it('pads single-digit cents', () => {
    expect(formatChf(1209)).toBe('CHF 12.09');
  });

  it('handles large values', () => {
    expect(formatChf(123456)).toBe('CHF 1234.56');
  });
});
