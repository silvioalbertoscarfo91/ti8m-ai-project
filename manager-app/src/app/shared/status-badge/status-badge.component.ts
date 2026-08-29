import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { OrderStatus } from '../../models/order.model';
import { ReservationStatus } from '../../models/reservation.model';

type AnyStatus = OrderStatus | ReservationStatus;

/** Coloured status pill. Never colour-only — the status text is always shown. */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  templateUrl: './status-badge.component.html'
})
export class StatusBadgeComponent {
  readonly status = input.required<AnyStatus>();

  protected readonly classes = computed(() => {
    switch (this.status()) {
      case 'CONFIRMED':
      case 'DELIVERED':
        return 'border-success/40 bg-success/10 text-success';
      case 'PREPARING':
      case 'ORDERED':
        return 'border-warning/40 bg-warning/10 text-warning';
      case 'CANCELLED':
        return 'border-danger/40 bg-danger/10 text-danger';
      default:
        return 'border-line bg-muted text-ink-soft';
    }
  });
}
