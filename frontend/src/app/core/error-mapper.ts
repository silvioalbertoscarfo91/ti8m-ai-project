/**
 * Shared RFC 9457 Problem Details `code` → Transloco key mapper.
 *
 * The backend returns `application/problem+json` carrying a machine-readable
 * UPPER_SNAKE `code` field. The frontend renders that code as a localized
 * message via Transloco. Reused by the reservation (09) and order (08) flows.
 *
 * Known codes resolve to `errors.<CODE>`; anything unknown or missing falls
 * back to the generic key so the user always sees a sensible message.
 */

export const GENERIC_ERROR_KEY = 'errors.generic';

/** Codes the backend can emit (see tasks 05/06/07 interface contracts). */
export const KNOWN_ERROR_CODES = [
  'PARTY_TOO_LARGE',
  'SLOT_FULL',
  'INVALID_DURATION',
  'VALIDATION_ERROR',
  'ITEM_UNAVAILABLE',
  'EMPTY_ORDER',
  'NO_ACTIVE_RESERVATION',
  'INVALID_CODE',
  'RESERVATION_EXPIRED',
  'RATE_LIMITED',
  'NOT_FOUND'
] as const;

export type KnownErrorCode = (typeof KNOWN_ERROR_CODES)[number];

const KNOWN = new Set<string>(KNOWN_ERROR_CODES);

/** Minimal shape of an RFC 9457 Problem Details body with a machine code. */
export interface ProblemDetails {
  code?: string;
  status?: number;
  title?: string;
  detail?: string;
}

/** Map a bare `code` to its Transloco key, falling back to the generic key. */
export function errorCodeToTranslocoKey(code: string | null | undefined): string {
  if (code && KNOWN.has(code)) {
    return `errors.${code}`;
  }
  return GENERIC_ERROR_KEY;
}

/** Map a Problem Details body (or anything) to a Transloco key. */
export function problemDetailsToTranslocoKey(problem: ProblemDetails | null | undefined): string {
  return errorCodeToTranslocoKey(problem?.code);
}
