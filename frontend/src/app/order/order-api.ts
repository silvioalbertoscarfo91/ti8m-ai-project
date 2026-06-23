import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateOrderRequest, OrderResponse } from './order.models';

/** Typed client for `POST /api/orders` and `GET /api/orders/{publicId}` (task 07 contract). */
@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly http = inject(HttpClient);

  placeOrder(request: CreateOrderRequest): Observable<OrderResponse> {
    return this.http.post<OrderResponse>('/api/orders', request);
  }

  getOrder(publicId: string): Observable<OrderResponse> {
    return this.http.get<OrderResponse>(`/api/orders/${publicId}`);
  }
}
