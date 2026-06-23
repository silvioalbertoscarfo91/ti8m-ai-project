import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ReservationApi } from './reservation-api';
import { googleCalendarUrl } from './google-calendar';
import { ReservationConfirmation } from './reservation.models';

/** Presentational reservation confirmation: details + ICS download + Google Calendar link. */
@Component({
  selector: 'app-reservation-confirmation',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="rounded-lg border border-line bg-surface p-6">
      <h2 class="text-2xl font-semibold text-ink">{{ t('reservation.confirmation.title') }}</h2>

      <dl class="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt class="text-ink-soft">{{ t('reservation.confirmation.reference') }}</dt>
        <dd class="font-medium text-ink tabular-nums">{{ reservation().publicId }}</dd>

        <dt class="text-ink-soft">{{ t('reservation.confirmation.table', { n: reservation().tableNumber }) }}</dt>
        <dd class="text-ink">{{ t('reservation.confirmation.guests', { n: reservation().partySize }) }}</dd>
      </dl>

      <p class="mt-2 text-base text-ink">{{ when() }}</p>

      <div class="mt-6 flex flex-wrap gap-3">
        <a
          [href]="icsHref()"
          download
          class="inline-flex h-10 items-center rounded-md border border-ink px-4 text-sm font-medium text-ink transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {{ t('reservation.confirmation.ics') }}
        </a>
        <a
          [href]="gcalHref()"
          target="_blank"
          rel="noopener"
          class="inline-flex h-10 items-center rounded-md bg-gold px-4 text-sm font-semibold text-white transition-colors hover:bg-gold-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          {{ t('reservation.confirmation.gcal') }}
        </a>
      </div>
    </div>
  `
})
export class ReservationConfirmationView {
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
