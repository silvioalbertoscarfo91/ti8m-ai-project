import { describe, expect, it } from 'vitest';
import { googleCalendarUrl } from './google-calendar';

describe('googleCalendarUrl', () => {
  // 19:00 CEST (+02:00) == 17:00 UTC; +90 min == 18:30 UTC.
  const conf = { slotStart: '2026-06-24T19:00:00+02:00', durationMinutes: 90, partySize: 4 };

  it('builds a TEMPLATE render URL with UTC start/end', () => {
    const url = googleCalendarUrl(conf, { title: 'Reservation', location: 'Bern', details: 'x' });
    expect(url).toContain('https://calendar.google.com/calendar/render?');
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain('dates=20260624T170000Z%2F20260624T183000Z');
  });

  it('encodes title and location', () => {
    const url = googleCalendarUrl(conf, {
      title: 'Reservation at Terrazza',
      location: 'Loeb rooftop, Bern',
      details: 'Table for 4'
    });
    expect(url).toContain('text=Reservation+at+Terrazza');
    expect(url).toContain('location=Loeb+rooftop%2C+Bern');
  });
});
