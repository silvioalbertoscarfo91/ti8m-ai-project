import { TestBed } from '@angular/core/testing';
import { describe, expect, it, afterEach } from 'vitest';
import { TableGroupComponent } from './table-group.component';
import { TableGroup, ReservationDetail } from '../../models/reservation.model';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

const RES: ReservationDetail = {
  id: 1,
  name: 'Ada Lovelace',
  partySize: 2,
  phone: '079 000 00 00',
  code: '0042',
  start: '2026-06-23T18:00:00+02:00',
  end: '2026-06-23T20:00:00+02:00',
  status: 'CONFIRMED'
};

const GROUP: TableGroup = {
  tableId: 5,
  tableNumber: 8,
  capacity: 4,
  area: 'Garden',
  reservations: [RES]
};

function render(group: TableGroup): HTMLElement {
  TestBed.configureTestingModule({
    imports: [TableGroupComponent, getTranslocoTestingModule()]
  });
  const fixture = TestBed.createComponent(TableGroupComponent);
  fixture.componentRef.setInput('group', group);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('TableGroupComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders one reservation card per reservation and the table number in the heading', () => {
    const el = render(GROUP);
    const heading = el.querySelector('h3') as HTMLElement;
    expect(heading.textContent).toContain('Table 8');
    const cards = el.querySelectorAll('app-reservation-card');
    expect(cards.length).toBe(1);
  });

  it('renders two cards for two reservations', () => {
    const group: TableGroup = {
      ...GROUP,
      reservations: [RES, { ...RES, id: 2, name: 'Grace Hopper' }]
    };
    const el = render(group);
    expect(el.querySelectorAll('app-reservation-card').length).toBe(2);
  });
});
