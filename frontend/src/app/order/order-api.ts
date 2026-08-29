import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateOrderRequest, OpenSessionRequest, OrderResponse, OrderSession } from './order.models';

/** Typed client for the ordering endpoints (tasks 02/07 contracts). */
@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);

  openSession(request: OpenSessionRequest): Observable<OrderSession> {
    return this.http.post<OrderSession>('/api/orders/session', request);
  }

  placeOrder(request: CreateOrderRequest): Observable<OrderResponse> {
    return this.http.post<OrderResponse>('/api/orders', request);
  }

  getOrder(publicId: string): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`/api/orders/${publicId}`);
  }
}
