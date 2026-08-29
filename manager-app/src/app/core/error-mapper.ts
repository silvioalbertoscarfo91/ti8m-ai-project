/**
 * Shared RFC 9457 Problem Details `code` → Transloco key mapper.
 *
 * The backend returns `application/problem+json` carrying a machine-readable
 * UPPER_SNAKE `code` field. The frontend renders that code as a localized
 * message via Transloco. Known codes resolve to `errors.<CODE>`; anything
 * unknown or missing falls back to the generic key.
 */

export const GENERIC_ERROR_KEY = 'errors.generic';

/** Codes the manager backend can emit. */
export const KNOWN_ERROR_CODES = [
  'ILLEGAL_STATUS_TRANSITION',
  'VALIDATION_ERROR',
  'INVALID_CREDENTIALS',
  'NOT_FOUND',
  'UNAUTHORIZED',
  'FORBIDDEN'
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
