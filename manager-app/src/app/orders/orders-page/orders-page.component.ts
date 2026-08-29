import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { FilterScope } from '../../models/filter.model';
import { ManagerOrder, OrderStatus } from '../../models/order.model';
import { FilterStore } from '../../shared/filter.store';
import { FilterBarComponent } from '../../shared/filter-bar/filter-bar.component';
import { PollingService, DEFAULT_POLL_INTERVAL_MS } from '../../shared/polling.service';
import { OrdersService } from '../orders.service';
import { OrderCardComponent } from '../order-card/order-card.component';
import { OrderStatusFilterComponent } from '../order-status-filter/order-status-filter.component';

/** Sort orders FIFO — oldest placedAt first. Pure for clarity/testing. */
export function sortFifo(orders: ManagerOrder[]): ManagerOrder[] {
  return [...orders].sort((a, b) => a.placedAt.localeCompare(b.placedAt));
}

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoDirective,
    FilterBarComponent,
    OrderStatusFilterComponent,
    OrderCardComponent
  ],
  templateUrl: './orders-page.component.html'
})
export class OrdersPageComponent {
  private readonly filterStore = inject(FilterStore);
  private readonly service = inject(OrdersService);
  private readonly polling = inject(PollingService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly orders = signal<ManagerOrder[]>([]);
  protected readonly loading = signal(true);

  private readonly statuses = signal<OrderStatus[] | 'ACTIVE'>('ACTIVE');

  constructor() {
    this.polling
      .pollWhileActive(
        DEFAULT_POLL_INTERVAL_MS,
        () => this.service.getOrders(this.filterStore.scope(), this.statuses()),
        () => this.stopLoading()
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (orders) => {
          this.applyOrders(orders);
          this.stopLoading();
        },
        error: () => this.stopLoading()
      });
  }

  onScopeChange(scope: FilterScope): void {
    this.filterStore.setScope(scope);
    this.refresh();
  }

  onStatusesChange(statuses: OrderStatus[] | 'ACTIVE'): void {
    this.statuses.set(statuses);
    this.refresh();
  }

  /** Applies the status it receives as an optimistic local update.
   * (The rollback on failure is emitted by OrderStatusControlComponent, not here.) */
  onAdvance(id: number, status: OrderStatus): void {
    this.orders.update((list) =>
      list.map((o) => (o.id === id ? { ...o, status } : o))
    );
  }

  private applyOrders(orders: ManagerOrder[]): void {
    this.orders.set(sortFifo(orders));
  }

  private stopLoading(): void {
    this.loading.set(false);
  }

  private refresh(): void {
    this.loading.set(true);
    this.service.getOrders(this.filterStore.scope(), this.statuses()).subscribe({
      next: (orders) => {
        this.applyOrders(orders);
        this.stopLoading();
      },
      error: () => this.stopLoading()
    });
  }
}
