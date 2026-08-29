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
import { TableGroup } from '../../models/reservation.model';
import { FilterStore } from '../../shared/filter.store';
import { FilterBarComponent } from '../../shared/filter-bar/filter-bar.component';
import { PollingService, DEFAULT_POLL_INTERVAL_MS } from '../../shared/polling.service';
import { groupByTable, ReservationsService } from '../reservations.service';
import { TableGroupComponent } from '../table-group/table-group.component';
import { FreeTablesPanelComponent } from '../free-tables-panel/free-tables-panel.component';
import { WalkInFinderComponent } from '../walk-in-finder/walk-in-finder.component';

@Component({
  selector: 'app-reservations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoDirective,
    FilterBarComponent,
    TableGroupComponent,
    FreeTablesPanelComponent,
    WalkInFinderComponent
  ],
  templateUrl: './reservations-page.component.html'
})
export class ReservationsPageComponent {
  private readonly filterStore = inject(FilterStore);
  private readonly service = inject(ReservationsService);
  private readonly polling = inject(PollingService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly scope = this.filterStore.scope;
  protected readonly groups = signal<TableGroup[]>([]);
  protected readonly loading = signal(true);

  constructor() {
    this.polling
      .pollWhileActive(
        DEFAULT_POLL_INTERVAL_MS,
        () => this.service.getReservations(this.scope()),
        () => this.loading.set(false)
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.groups.set(groupByTable(rows));
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
  }

  onScopeChange(scope: FilterScope): void {
    this.loading.set(true);
    this.filterStore.setScope(scope);
    this.service.getReservations(scope).subscribe({
      next: (rows) => {
        this.groups.set(groupByTable(rows));
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
