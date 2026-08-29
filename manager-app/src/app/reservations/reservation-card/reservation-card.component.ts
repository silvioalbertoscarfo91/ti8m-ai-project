import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ReservationDetail } from '../../models/reservation.model';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';

/** Extract HH:mm from an ISO datetime (or pass through plain HH:mm). */
export function timeOf(value: string): string {
  const match = /T(\d{2}:\d{2})/.exec(value);
  if (match) {
    return match[1];
  }
  return value.length >= 5 ? value.slice(0, 5) : value;
}

@Component({
  selector: 'app-reservation-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective, StatusBadgeComponent],
  templateUrl: './reservation-card.component.html'
})
export class ReservationCardComponent {
  readonly reservation = input.required<ReservationDetail>();
  readonly area = input<string>('');

  protected readonly window = computed(
    () => `${timeOf(this.reservation().start)}–${timeOf(this.reservation().end)}`
  );
}
