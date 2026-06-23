import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AvailabilitySlot,
  ReservationConfirmation,
  ReservationRequest,
  ServicePeriod
} from './reservation.models';

export interface AvailabilityQuery {
  date: string;
  service: ServicePeriod;
  partySize: number;
  durationMinutes: number;
}

/** Typed client for the reservation endpoints (tasks 05/06 contracts). */
@Injectable({ providedIn: 'root' })
export class ReservationApi {
  private readonly http = inject(HttpClient);

  getAvailability(q: AvailabilityQuery): Observable<AvailabilitySlot[]> {
    const params = new HttpParams()
      .set('date', q.date)
      .set('service', q.service)
      .set('partySize', q.partySize)
      .set('durationMinutes', q.durationMinutes);
    return this.http.get<AvailabilitySlot[]>('/api/reservations/availability', { params });
  }

  create(body: ReservationRequest): Observable<ReservationConfirmation> {
    return this.http.post<ReservationConfirmation>('/api/reservations', body);
  }

  getByPublicId(publicId: string): Observable<ReservationConfirmation> {
    return this.http.get<ReservationConfirmation>(`/api/reservations/${publicId}`);
  }

  /** Link target for the ICS download. */
  icsUrl(publicId: string): string {
    return `/api/reservations/${publicId}/calendar.ics`;
  }
}
