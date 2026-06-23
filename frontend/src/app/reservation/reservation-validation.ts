import { MAX_ONLINE_PARTY } from './reservation.models';

/**
 * Client-side validators mirroring the server's Bean Validation rules
 * (task 06). Phone uses regex only — libphonenumber is out of scope for the
 * MVP, so these patterns match the backend's `@Pattern`s exactly.
 */

// Pragmatic email check; the server is authoritative via `@Email`.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Country code e.g. +41, +1, +999 (BE: ^\+[1-9]\d{0,2}$).
const PHONE_COUNTRY_CODE = /^\+[1-9]\d{0,2}$/;

// National number: digits and spaces only.
const PHONE_NUMBER = /^[\d ]{3,}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

export function isValidPhoneCountryCode(value: string): boolean {
  return PHONE_COUNTRY_CODE.test(value.trim());
}

export function isValidPhoneNumber(value: string): boolean {
  return PHONE_NUMBER.test(value.trim());
}

/** Party of 10+ must phone the restaurant; online booking is blocked. */
export function partyExceedsOnlineLimit(partySize: number): boolean {
  return partySize >= MAX_ONLINE_PARTY + 1;
}

export function isValidPartySize(partySize: number): boolean {
  return Number.isInteger(partySize) && partySize >= 1 && partySize <= MAX_ONLINE_PARTY;
}
