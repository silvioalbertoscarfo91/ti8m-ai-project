import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { FilterScope } from '../../models/filter.model';
import { FreeTable } from '../../models/reservation.model';
import { ReservationsService } from '../reservations.service';
import { timeOf } from '../reservation-card/reservation-card.component';

@Component({
  selector: 'app-free-tables-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoDirective],
  templateUrl: './free-tables-panel.component.html'
})
export class FreeTablesPanelComponent {
  readonly scope = input.required<FilterScope>();

  private readonly service = inject(ReservationsService);

  protected readonly open = signal(false);
  protected readonly loading = signal(false);
  protected readonly tables = signal<FreeTable[]>([]);

  protected fmt = timeOf;

  toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.load();
    }
  }

  private load(): void {
    this.loading.set(true);
    this.service.getFreeTables(this.scope()).subscribe({
      next: (tables) => {
        this.tables.set(tables);
        this.loading.set(false);
      },
      error: () => {
        this.tables.set([]);
        this.loading.set(false);
      }
    });
  }
}
