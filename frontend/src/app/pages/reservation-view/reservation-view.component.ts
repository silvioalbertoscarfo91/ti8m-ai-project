import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { ReservationApi } from '../../reservation/reservation-api';
import { ReservationConfirmationComponent } from '../../reservation/reservation-confirmation/reservation-confirmation.component';
import { ReservationConfirmation } from '../../reservation/reservation.models';
import { GENERIC_ERROR_KEY, problemDetailsToTranslocoKey } from '../../core/error-mapper';

/** Re-open a reservation by its `publicId` (route param) — renders the same confirmation. */
@Component({
  selector: 'app-reservation-view',
  imports: [TranslocoDirective, ReservationConfirmationComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reservation-view.component.html'
})
export class ReservationViewComponent {
  private readonly api = inject(ReservationApi);
  private readonly route = inject(ActivatedRoute);

  protected readonly state = signal<'loading' | 'loaded' | 'error'>('loading');
  protected readonly errorKey = signal('reservation.confirmation.loadError');
  protected readonly confirmation = signal<ReservationConfirmation | null>(null);

  constructor() {
    const publicId = this.route.snapshot.paramMap.get('publicId') ?? '';
    this.api.getByPublicId(publicId).subscribe({
      next: (c) => {
        this.confirmation.set(c);
        this.state.set('loaded');
      },
      error: (err: HttpErrorResponse) => {
        // Known business codes show their specific message; otherwise the
        // re-open-specific "couldn't load that reservation".
        const key = problemDetailsToTranslocoKey(err.error);
        this.errorKey.set(key === GENERIC_ERROR_KEY ? 'reservation.confirmation.loadError' : key);
        this.state.set('error');
      }
    });
  }
}
