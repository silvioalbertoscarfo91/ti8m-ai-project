/** Reservation domain types — mirror tasks 05/06 interface contracts exactly. */

export type ServicePeriod = 'LUNCH' | 'DINNER';

/** Allowed turn-times (minutes) per service period (task 05 contract). */
export const DURATIONS: Record<ServicePeriod, readonly number[]> = {
  LUNCH: [30, 45, 60],
  DINNER: [60, 90]
} as const;

/** Largest online party; 10+ is directed to phone the restaurant (story 13). */
export const MAX_ONLINE_PARTY = 9;

/** Slot from `GET /api/reservations/availability`. */
export interface AvailabilitySlot {
  slotStart: string;
  availableTables: number;
}

/** Body for `POST /api/reservations`. */
export interface ReservationRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  partySize: number;
  service: ServicePeriod;
  slotStart: string;
  durationMinutes: number;
}

/** Confirmation body from POST / `GET /api/reservations/{publicId}`. */
export interface ReservationConfirmation {
  reservationId: number;
  publicId: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode: string;
  phoneNumber: string;
  partySize: number;
  service: ServicePeriod;
  slotStart: string;
  durationMinutes: number;
  tableNumber: number;
  /** Server-generated 4-digit ordering code (leading zeros preserved), e.g. "0042". */
  code: string;
  status: 'CONFIRMED';
}

export function durationsFor(service: ServicePeriod): readonly number[] {
  return DURATIONS[service];
}
