import { describe, expect, it } from 'vitest';
import {
  errorCodeToTranslocoKey,
  problemDetailsToTranslocoKey,
  GENERIC_ERROR_KEY,
  KNOWN_ERROR_CODES
} from './error-mapper';

describe('error-mapper', () => {
  it('resolves every known code to its errors.<CODE> key', () => {
    for (const code of KNOWN_ERROR_CODES) {
      expect(errorCodeToTranslocoKey(code)).toBe(`errors.${code}`);
    }
  });

  it('maps a known code (SLOT_FULL) to its key', () => {
    expect(errorCodeToTranslocoKey('SLOT_FULL')).toBe('errors.SLOT_FULL');
  });

  it('falls back to the generic key for an unknown code', () => {
    expect(errorCodeToTranslocoKey('TOTALLY_UNKNOWN')).toBe(GENERIC_ERROR_KEY);
  });

  it('falls back to the generic key for null/undefined/empty', () => {
    expect(errorCodeToTranslocoKey(null)).toBe(GENERIC_ERROR_KEY);
    expect(errorCodeToTranslocoKey(undefined)).toBe(GENERIC_ERROR_KEY);
    expect(errorCodeToTranslocoKey('')).toBe(GENERIC_ERROR_KEY);
  });

  it('reads the code off a Problem Details body', () => {
    expect(problemDetailsToTranslocoKey({ code: 'ITEM_UNAVAILABLE', status: 422 })).toBe(
      'errors.ITEM_UNAVAILABLE'
    );
  });

  it('falls back to generic for a Problem Details with no/unknown code', () => {
    expect(problemDetailsToTranslocoKey({ status: 500 })).toBe(GENERIC_ERROR_KEY);
    expect(problemDetailsToTranslocoKey(null)).toBe(GENERIC_ERROR_KEY);
  });
});
