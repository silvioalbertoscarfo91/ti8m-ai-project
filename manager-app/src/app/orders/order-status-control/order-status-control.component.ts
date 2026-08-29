import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslocoDirective } from '@jsverse/transloco';
import { ManagerOrder, OrderStatus, orderStatusTransitions } from '../../models/order.model';
import { problemDetailsToTranslocoKey } from '../../core/error-mapper';
import { OrdersService } from '../orders.service';

/**
 * Renders an advance button per legal next status (from orderStatusTransitions).
 * Applies an optimistic status change and rolls back if the PATCH fails
 * (e.g. HTTP 409 illegal transition).
 */
@Component({
  selector: 'app-order-status-control',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  templateUrl: './order-status-control.component.html'
})
export class OrderStatusControlComponent {
  readonly order = input.required<ManagerOrder>();
  readonly advance = output<OrderStatus>();

  private readonly service = inject(OrdersService);

  protected readonly busy = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  protected readonly nextStates = computed<OrderStatus[]>(
    () => orderStatusTransitions[this.order().status]
  );

  advanceTo(next: OrderStatus): void {
    const previous = this.order().status;
    this.busy.set(true);
    this.errorKey.set(null);
    // Optimistic update.
    this.advance.emit(next);

    this.service.updateStatus(this.order().id, next).subscribe({
      next: () => this.busy.set(false),
      error: (err: HttpErrorResponse) => {
        // Roll back on failure (incl. 409 illegal transition).
        this.advance.emit(previous);
        this.errorKey.set(problemDetailsToTranslocoKey(err?.error));
        this.busy.set(false);
      }
    });
  }
}
