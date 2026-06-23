import { describe, expect, it } from 'vitest';
import {
  isValidEmail,
  isValidPhoneCountryCode,
  isValidPhoneNumber,
  isValidPartySize,
  partyExceedsOnlineLimit
} from './reservation-validation';
import { durationsFor } from './reservation.models';

describe('reservation validation', () => {
  it('accepts valid emails, rejects malformed', () => {
    expect(isValidEmail('guest@example.ch')).toBe(true);
    expect(isValidEmail('a.b@sub.domain.com')).toBe(true);
    expect(isValidEmail('nope')).toBe(false);
    expect(isValidEmail('no@domain')).toBe(false);
    expect(isValidEmail('with space@x.com')).toBe(false);
  });

  it('validates phone country code (^\\+[1-9]\\d{0,2}$)', () => {
    expect(isValidPhoneCountryCode('+41')).toBe(true);
    expect(isValidPhoneCountryCode('+1')).toBe(true);
    expect(isValidPhoneCountryCode('+999')).toBe(true);
    expect(isValidPhoneCountryCode('41')).toBe(false);
    expect(isValidPhoneCountryCode('+0')).toBe(false);
    expect(isValidPhoneCountryCode('+1234')).toBe(false);
  });

  it('validates phone number (digits/spaces)', () => {
    expect(isValidPhoneNumber('079 123 45 67')).toBe(true);
    expect(isValidPhoneNumber('0791234567')).toBe(true);
    expect(isValidPhoneNumber('12')).toBe(false);
    expect(isValidPhoneNumber('079-123')).toBe(false);
  });

  it('party-size guard: 1–9 ok, 10+ blocked', () => {
    expect(isValidPartySize(1)).toBe(true);
    expect(isValidPartySize(9)).toBe(true);
    expect(isValidPartySize(10)).toBe(false);
    expect(partyExceedsOnlineLimit(9)).toBe(false);
    expect(partyExceedsOnlineLimit(10)).toBe(true);
    expect(partyExceedsOnlineLimit(12)).toBe(true);
  });

  it('exposes the per-service durations', () => {
    expect(durationsFor('LUNCH')).toEqual([30, 45, 60]);
    expect(durationsFor('DINNER')).toEqual([60, 90]);
  });
});
