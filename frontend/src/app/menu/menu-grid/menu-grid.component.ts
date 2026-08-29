import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { formatChf } from '../../core/currency';
import { groupMenu } from '../menu-grouping';
import { MenuItem } from '../menu.models';

/**
 * Presentational menu grid: groups items by the fixed category order, sorts by
 * name, renders each section as a card grid. Category headings are Transloco
 * keys (`menu.categories.<CATEGORY>`); prices format from integer cents as CHF.
 */
@Component({
  selector: 'app-menu-grid',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './menu-grid.component.html'
})
export class MenuGridComponent {
  readonly items = input.required<MenuItem[]>();

  protected readonly sections = computed(() => groupMenu(this.items()));

  protected price(item: MenuItem): string {
    return formatChf(item.priceCents);
  }
}
