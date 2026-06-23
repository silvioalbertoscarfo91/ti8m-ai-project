import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { of, throwError } from 'rxjs';
import { ReservationView } from './reservation-view';
import { ReservationApi } from '../reservation/reservation-api';
import { ReservationConfirmation } from '../reservation/reservation.models';
import { getTranslocoTestingModule } from '../../testing/transloco-testing';

const CONF: ReservationConfirmation = {
  reservationId: 7,
  publicId: 'pub-777',
  firstName: 'Grace',
  lastName: 'Hopper',
  email: 'grace@example.ch',
  phoneCountryCode: '+41',
  phoneNumber: '079 000 00 00',
  partySize: 3,
  service: 'DINNER',
  slotStart: '2026-06-24T19:00:00+02:00',
  durationMinutes: 90,
  tableNumber: 8,
  status: 'CONFIRMED'
};

function setup(api: Partial<ReservationApi>) {
  TestBed.configureTestingModule({
    imports: [ReservationView, getTranslocoTestingModule()],
    providers: [
      { provide: ReservationApi, useValue: api },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ publicId: 'pub-777' }) } } }
    ]
  });
  const fixture = TestBed.createComponent(ReservationView);
  fixture.detectChanges();
  return fixture;
}

describe('ReservationView (re-open by publicId)', () => {
  it('fetches by publicId and renders the same confirmation with an ICS link', () => {
    const fixture = setup({
      getByPublicId: () => of(CONF),
      icsUrl: (id: string) => `/api/reservations/${id}/calendar.ics`
    });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Reservation confirmed');
    expect(el.textContent).toContain('pub-777');
    const ics = el.querySelector('a[download]') as HTMLAnchorElement;
    expect(ics?.getAttribute('href')).toBe('/api/reservations/pub-777/calendar.ics');
  });

  it('shows a localized error when the reservation cannot be loaded', () => {
    const fixture = setup({
      getByPublicId: () => throwError(() => ({ error: { code: 'NOT_FOUND' } }))
    });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      "couldn't load that reservation"
    );
  });
});
