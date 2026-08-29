import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';
import { FilterScope } from '../../models/filter.model';
import { FreeTable } from '../../models/reservation.model';
import { ReservationsService } from '../reservations.service';
import { timeOf } from '../reservation-card/reservation-card.component';

/** Seat a walk-in: enter party size + time, find matching free tables. */
@Component({
  selector: 'app-walk-in-finder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslocoDirective],
  templateUrl: './walk-in-finder.component.html'
})
export class WalkInFinderComponent {
  readonly scope = input.required<FilterScope>();

  private readonly service = inject(ReservationsService);

  protected partySize = 2;
  protected time = '';
  protected readonly loading = signal(false);
  protected readonly searched = signal(false);
  protected readonly tables = signal<FreeTable[]>([]);

  protected fmt = timeOf;

  search(): void {
    const base = this.scope();
    const scope: FilterScope = this.time
      ? { ...base, from: this.time }
      : { ...base };
    this.searched.set(true);
    this.loading.set(true);
    this.service.getFreeTables(scope, this.partySize).subscribe({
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
