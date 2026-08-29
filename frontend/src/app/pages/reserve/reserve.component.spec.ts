import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { of, throwError } from 'rxjs';
import { ReserveComponent } from './reserve.component';
import { ReservationApi } from '../../reservation/reservation-api';
import { AvailabilitySlot, ReservationConfirmation } from '../../reservation/reservation.models';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

const SLOT: AvailabilitySlot = { slotStart: '2026-06-24T19:00:00+02:00', availableTables: 3 };
const CONF: ReservationConfirmation = {
  reservationId: 1,
  publicId: 'abc-123',
  firstName: 'Ada',
  lastName: 'Byron',
  email: 'ada@example.ch',
  phoneCountryCode: '+41',
  phoneNumber: '079 123 45 67',
  partySize: 2,
  service: 'DINNER',
  slotStart: SLOT.slotStart,
  durationMinutes: 90,
  tableNumber: 5,
  code: '0042',
  status: 'CONFIRMED'
};

class ApiStub {
  availability = of<AvailabilitySlot[]>([SLOT]);
  createResult = of<ReservationConfirmation>(CONF);
  getAvailability() {
    return this.availability;
  }
  create() {
    return this.createResult;
  }
  icsUrl(id: string) {
    return `/api/reservations/${id}/calendar.ics`;
  }
  getByPublicId() {
    return of(CONF);
  }
}

function setup(api: ApiStub) {
  TestBed.configureTestingModule({
    imports: [ReserveComponent, getTranslocoTestingModule()],
    providers: [{ provide: ReservationApi, useValue: api }]
  });
  const fixture = TestBed.createComponent(ReserveComponent);
  fixture.detectChanges();
  return fixture;
}

function fillContact(form: any) {
  form.patchValue({
    firstName: 'Ada',
    lastName: 'Byron',
    email: 'ada@example.ch',
    phoneCountryCode: '+41',
    phoneNumber: '079 123 45 67'
  });
}

describe('ReserveComponent', () => {
  let api: ApiStub;
  beforeEach(() => (api = new ApiStub()));

  it('party size ≥ 10 shows the call-us message + phone and hides the find/submit flow', () => {
    const fixture = setup(api);
    const cmp = fixture.componentInstance as any;
    cmp.form.controls.partySize.setValue(10);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('please call us');
    expect(text).toContain('+41 31 000 00 00');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Find tables');
  });

  it('flags an invalid email client-side (form invalid)', () => {
    const fixture = setup(api);
    const cmp = fixture.componentInstance as any;
    fillContact(cmp.form);
    cmp.form.controls.email.setValue('not-an-email');
    expect(cmp.form.controls.email.invalid).toBe(true);
  });

  it('shows only BE-returned slots, books, and renders the confirmation with ICS + Google Calendar links', () => {
    const fixture = setup(api);
    const cmp = fixture.componentInstance as any;
    cmp.form.controls.date.setValue('2026-06-24');
    cmp.findSlots();
    fixture.detectChanges();
    expect(cmp.slots()).toEqual([SLOT]);

    cmp.selectSlot(SLOT);
    fillContact(cmp.form);
    fixture.detectChanges();
    cmp.submit();
    fixture.detectChanges();

    expect(cmp.confirmation()).toEqual(CONF);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Reservation confirmed');
    const ics = el.querySelector('a[download]') as HTMLAnchorElement;
    expect(ics?.getAttribute('href')).toBe('/api/reservations/abc-123/calendar.ics');
    const gcal = Array.from(el.querySelectorAll('a')).find((a) =>
      a.href.includes('calendar.google.com')
    );
    expect(gcal).toBeTruthy();
  });

  it('renders a localized SLOT_FULL message via the shared mapper', () => {
    api.createResult = throwError(() => ({ error: { code: 'SLOT_FULL' } }));
    const fixture = setup(api);
    const cmp = fixture.componentInstance as any;
    cmp.form.controls.date.setValue('2026-06-24');
    cmp.selectSlot(SLOT);
    fillContact(cmp.form);
    fixture.detectChanges();
    cmp.submit();
    fixture.detectChanges();
    expect(cmp.submitErrorKey()).toBe('errors.SLOT_FULL');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'no longer available'
    );
  });
});
