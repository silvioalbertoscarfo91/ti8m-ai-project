import { ReservationConfirmation } from './reservation.models';

/** Format a Date as Google Calendar UTC basic format: YYYYMMDDTHHMMSSZ. */
function toGCalUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * Build an "Add to Google Calendar" template URL (a pure link, no OAuth).
 * Start = `slotStart`; end = start + `durationMinutes`.
 */
export function googleCalendarUrl(
  confirmation: Pick<ReservationConfirmation, 'slotStart' | 'durationMinutes' | 'partySize'>,
  opts: { title: string; location: string; details: string }
): string {
  const start = new Date(confirmation.slotStart);
  const end = new Date(start.getTime() + confirmation.durationMinutes * 60_000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: opts.title,
    dates: `${toGCalUtc(start)}/${toGCalUtc(end)}`,
    details: opts.details,
    location: opts.location
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
