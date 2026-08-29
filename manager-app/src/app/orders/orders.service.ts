import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { FilterScope } from '../models/filter.model';
import { ManagerOrder, OrderStatus } from '../models/order.model';
import { scopeToParams } from '../core/scope-params';

/**
 * Build the `status` query-param value. The literal 'ACTIVE' passes through
 * unchanged; an array of statuses is joined into a comma-separated list.
 * Returns null when there is nothing to filter by (no param should be sent).
 */
export function statusesToParam(statuses: OrderStatus[] | 'ACTIVE'): string | null {
  if (statuses === 'ACTIVE') {
    return 'ACTIVE';
  }
  if (statuses.length === 0) {
    return null;
  }
  return statuses.join(',');
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);

  getOrders(scope: FilterScope, statuses: OrderStatus[] | 'ACTIVE'): Observable<ManagerOrder[]> {
    let params = scopeToParams(scope);
    const status = statusesToParam(statuses);
    if (status !== null) {
      params = params.set('status', status);
    }
    return this.http.get<ManagerOrder[]>('/api/manager/orders', { params });
  }

  updateStatus(id: number, status: OrderStatus): Observable<{ id: number; status: OrderStatus }> {
    return this.http.patch<{ id: number; status: OrderStatus }>(
      `/api/manager/orders/${id}/status`,
      { status }
    );
  }
}
