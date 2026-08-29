import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FilterScope } from '../models/filter.model';
import { FreeTable, ManagerReservation, TableGroup } from '../models/reservation.model';
import { scopeToParams } from '../core/scope-params';

/**
 * Group per-(table,reservation) rows into one TableGroup per table.
 * - Reservations within a group are sorted by `start` ascending.
 * - Rows whose `reservation` is null/absent become an empty group.
 * - No duplicate table groups (rows merge by tableId).
 */
export function groupByTable(rows: ManagerReservation[]): TableGroup[] {
  const groups = new Map<number, TableGroup>();

  for (const row of rows) {
    let group = groups.get(row.tableId);
    if (!group) {
      group = {
        tableId: row.tableId,
        tableNumber: row.tableNumber,
        capacity: row.capacity,
        area: row.area,
        reservations: []
      };
      groups.set(row.tableId, group);
    }
    if (row.reservation) {
      group.reservations.push(row.reservation);
    }
  }

  const result = [...groups.values()];
  for (const group of result) {
    group.reservations.sort((a, b) => a.start.localeCompare(b.start));
  }
  return result;
}

@Injectable({ providedIn: 'root' })
export class ReservationsService {
  private readonly http = inject(HttpClient);

  getReservations(scope: FilterScope): Observable<ManagerReservation[]> {
    return this.http.get<ManagerReservation[]>('/api/manager/reservations', {
      params: scopeToParams(scope)
    });
  }

  getFreeTables(scope: FilterScope, partySize?: number): Observable<FreeTable[]> {
    let params = scopeToParams(scope);
    if (partySize != null) {
      params = params.set('partySize', String(partySize));
    }
    return this.http.get<FreeTable[]>('/api/manager/tables/free', { params });
  }
}
