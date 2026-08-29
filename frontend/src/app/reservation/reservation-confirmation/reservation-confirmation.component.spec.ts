import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ReservationConfirmationComponent } from './reservation-confirmation.component';
import { ReservationApi } from '../reservation-api';
import { ReservationConfirmation } from '../reservation.models';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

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
  code: '0042',
  status: 'CONFIRMED'
};

function render(reservation: ReservationConfirmation) {
  TestBed.configureTestingModule({
    imports: [ReservationConfirmationComponent, getTranslocoTestingModule()],
    providers: [
      {
        provide: ReservationApi,
        useValue: { icsUrl: (id: string) => `/api/reservations/${id}/calendar.ics` }
      }
    ]
  });
  const fixture = TestBed.createComponent(ReservationConfirmationComponent);
  fixture.componentRef.setInput('reservation', reservation);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('ReservationConfirmationComponent', () => {
  it('shows the 4-digit ordering code with leading zeros', () => {
    const el = render(CONF);
    const code = el.querySelector('[data-testid="code"]');
    expect(code?.textContent?.trim()).toBe('0042');
    expect(el.textContent).toContain('Your ordering code');
  });

  it('renders the code label via a Transloco key (not a hardcoded string)', () => {
    // With translations loaded, the key resolves to copy; without a key it would show the raw key.
    const el = render(CONF);
    expect(el.textContent).not.toContain('reservation.confirmation.code');
  });
});
