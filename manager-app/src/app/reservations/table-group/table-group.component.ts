import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { TableGroup } from '../../models/reservation.model';
import { ReservationCardComponent } from '../reservation-card/reservation-card.component';

@Component({
  selector: 'app-table-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective, ReservationCardComponent],
  templateUrl: './table-group.component.html'
})
export class TableGroupComponent {
  readonly group = input.required<TableGroup>();
}
