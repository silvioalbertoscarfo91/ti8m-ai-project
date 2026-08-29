import { describe, expect, it } from 'vitest';
import { groupByTable } from './reservations.service';
import { ManagerReservation, ReservationDetail } from '../models/reservation.model';

function res(id: number, start: string): ReservationDetail {
  return {
    id,
    name: `Guest ${id}`,
    partySize: 2,
    phone: '+41000',
    code: '1234',
    start,
    end: start,
    status: 'CONFIRMED'
  };
}

function row(tableId: number, reservation: ReservationDetail | null): ManagerReservation {
  return {
    tableId,
    tableNumber: tableId,
    capacity: 4,
    area: 'Terrace',
    reservation: reservation as ReservationDetail
  };
}

describe('groupByTable', () => {
  it('groups rows by tableId without duplicate groups', () => {
    const rows = [
      row(1, res(10, '2026-06-23T12:00')),
      row(1, res(11, '2026-06-23T14:00')),
      row(2, res(20, '2026-06-23T13:00'))
    ];
    const groups = groupByTable(rows);
    expect(groups).toHaveLength(2);
    expect(groups.find((g) => g.tableId === 1)?.reservations).toHaveLength(2);
  });

  it('sorts each group reservations by start ascending', () => {
    const rows = [
      row(1, res(11, '2026-06-23T19:00')),
      row(1, res(10, '2026-06-23T12:00')),
      row(1, res(12, '2026-06-23T14:00'))
    ];
    const group = groupByTable(rows)[0];
    expect(group.reservations.map((r) => r.id)).toEqual([10, 12, 11]);
  });

  it('includes empty tables (null reservation) as empty groups', () => {
    const rows = [row(3, null)];
    const groups = groupByTable(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0].tableId).toBe(3);
    expect(groups[0].reservations).toEqual([]);
  });

  it('keeps an empty table empty even when merged with no reservation rows', () => {
    const rows = [row(4, null), row(4, null)];
    const groups = groupByTable(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0].reservations).toEqual([]);
  });
});
