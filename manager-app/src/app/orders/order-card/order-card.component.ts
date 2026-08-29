import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ManagerOrder, OrderStatus } from '../../models/order.model';
import { formatChf } from '../../core/currency';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { OrderStatusControlComponent } from '../order-status-control/order-status-control.component';

@Component({
  selector: 'app-order-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective, StatusBadgeComponent, OrderStatusControlComponent],
  templateUrl: './order-card.component.html'
})
export class OrderCardComponent {
  readonly order = input.required<ManagerOrder>();
  readonly advance = output<OrderStatus>();

  protected chf = formatChf;
}
