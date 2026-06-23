import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { ReservationApi } from '../reservation/reservation-api';
import { ReservationConfirmationView } from '../reservation/reservation-confirmation';
import { ReservationConfirmation } from '../reservation/reservation.models';
import { GENERIC_ERROR_KEY, problemDetailsToTranslocoKey } from '../core/error-mapper';

/** Re-open a reservation by its `publicId` (route param) — renders the same confirmation. */
@Component({
  selector: 'app-reservation-view',
  imports: [TranslocoDirective, ReservationConfirmationView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-2xl px-4 py-12 sm:px-6" *transloco="let t">
      <h1 class="text-3xl font-semibold text-ink sm:text-4xl">{{ t('reservation.title') }}</h1>
      @switch (state()) {
        @case ('loading') {
          <p class="mt-8 text-sm text-ink-soft">{{ t('reservation.picker.loading') }}</p>
        }
        @case ('error') {
          <p role="alert" class="mt-8 rounded-md border border-line bg-muted p-4">{{ t(errorKey()) }}</p>
        }
        @case ('loaded') {
          <div class="mt-8"><app-reservation-confirmation [reservation]="confirmation()!" /></div>
        }
      }
    </section>
  `
})
export class ReservationView {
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
