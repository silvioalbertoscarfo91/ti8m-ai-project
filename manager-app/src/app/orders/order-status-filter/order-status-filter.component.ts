import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ALL_ORDER_STATUSES, OrderStatus } from '../../models/order.model';

/**
 * "Active" quick toggle (emits 'ACTIVE') plus a multi-select of OrderStatus.
 * Selecting individual statuses turns the Active toggle off.
 */
@Component({
  selector: 'app-order-status-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  templateUrl: './order-status-filter.component.html'
})
export class OrderStatusFilterComponent {
  readonly statusesChange = output<OrderStatus[] | 'ACTIVE'>();

  protected readonly allStatuses = ALL_ORDER_STATUSES;
  protected readonly active = signal(true);
  protected readonly selected = signal<Set<OrderStatus>>(new Set());

  selectActive(): void {
    this.active.set(true);
    this.selected.set(new Set());
    this.statusesChange.emit('ACTIVE');
  }

  toggle(status: OrderStatus): void {
    this.active.set(false);
    const next = new Set(this.selected());
    if (next.has(status)) {
      next.delete(status);
    } else {
      next.add(status);
    }
    this.selected.set(next);
    this.statusesChange.emit([...next]);
  }
}
