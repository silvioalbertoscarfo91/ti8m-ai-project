import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';
import { FilterScope, ServicePeriod, SERVICE_WINDOWS } from '../../models/filter.model';
import { todayIso } from '../filter.store';

/**
 * Day picker (default today) + service quick-select (Lunch/Dinner pre-fill the
 * time window) or a custom from–to range. Emits the assembled FilterScope.
 */
@Component({
  selector: 'app-filter-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslocoDirective],
  templateUrl: './filter-bar.component.html'
})
export class FilterBarComponent {
  readonly scopeChange = output<FilterScope>();

  protected readonly date = signal(todayIso());
  protected readonly service = signal<ServicePeriod | null>(null);
  protected readonly from = signal<string>('');
  protected readonly to = signal<string>('');

  onDate(value: string): void {
    this.date.set(value);
    this.emit();
  }

  selectService(period: ServicePeriod | null): void {
    this.service.set(period);
    if (period) {
      this.from.set(SERVICE_WINDOWS[period].from);
      this.to.set(SERVICE_WINDOWS[period].to);
    }
    this.emit();
  }

  onFrom(value: string): void {
    this.from.set(value);
    this.service.set(null);
    this.emit();
  }

  onTo(value: string): void {
    this.to.set(value);
    this.service.set(null);
    this.emit();
  }

  private emit(): void {
    const scope: FilterScope = { date: this.date() };
    if (this.from()) {
      scope.from = this.from();
    }
    if (this.to()) {
      scope.to = this.to();
    }
    const svc = this.service();
    if (svc) {
      scope.service = svc;
    }
    this.scopeChange.emit(scope);
  }
}
