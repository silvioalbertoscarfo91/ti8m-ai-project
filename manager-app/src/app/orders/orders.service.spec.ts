import { describe, expect, it } from 'vitest';
import { statusesToParam } from './orders.service';

describe('statusesToParam', () => {
  it('passes the literal ACTIVE through unchanged', () => {
    expect(statusesToParam('ACTIVE')).toBe('ACTIVE');
  });

  it('joins multiple statuses into a comma-separated list', () => {
    expect(statusesToParam(['ORDERED', 'PREPARING'])).toBe('ORDERED,PREPARING');
  });

  it('returns a single status as-is', () => {
    expect(statusesToParam(['DELIVERED'])).toBe('DELIVERED');
  });

  it('returns null for an empty selection (no param sent)', () => {
    expect(statusesToParam([])).toBeNull();
  });
});
