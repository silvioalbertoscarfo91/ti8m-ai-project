import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ReservationApi } from '../reservation-api';
import { googleCalendarUrl } from '../google-calendar';
import { ReservationConfirmation } from '../reservation.models';

/** Presentational reservation confirmation: details + ICS download + Google Calendar link. */
@Component({
  selector: 'app-reservation-confirmation',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reservation-confirmation.component.html'
})
export class ReservationConfirmationComponent {
  private readonly api = inject(ReservationApi);
  private readonly transloco = inject(TranslocoService);

  readonly reservation = input.required<ReservationConfirmation>();

  protected readonly icsHref = computed(() => this.api.icsUrl(this.reservation().publicId));

  protected readonly when = computed(() => {
    const r = this.reservation();
    const start = new Date(r.slotStart);
    return start.toLocaleString('en-CH', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Zurich'
    });
  });

  protected readonly gcalHref = computed(() => {
    const r = this.reservation();
    return googleCalendarUrl(r, {
      title: this.transloco.translate('reservation.gcal.title'),
      location: this.transloco.translate('reservation.gcal.location'),
      details: this.transloco.translate('reservation.gcal.details', { party: r.partySize })
    });
  });
}
