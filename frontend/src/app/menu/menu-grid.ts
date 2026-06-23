import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { formatChf } from '../core/currency';
import { groupMenu } from './menu-grouping';
import { MenuItem } from './menu.models';

/**
 * Presentational menu grid: groups items by the fixed category order, sorts by
 * name, renders each section as a card grid. Category headings are Transloco
 * keys (`menu.categories.<CATEGORY>`); prices format from integer cents as CHF.
 */
@Component({
  selector: 'app-menu-grid',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="space-y-12">
      @for (section of sections(); track section.category) {
        <section [attr.aria-labelledby]="'cat-' + section.category">
          <h2
            [id]="'cat-' + section.category"
            class="border-b border-line pb-2 text-2xl font-semibold text-ink"
          >
            {{ t('menu.categories.' + section.category) }}
          </h2>
          <ul role="list" class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (item of section.items; track item.id) {
              <li class="flex flex-col rounded-lg border border-line bg-surface p-5">
                <div class="flex items-baseline justify-between gap-4">
                  <h3 class="font-display text-lg font-medium text-ink">{{ item.name }}</h3>
                  <span class="shrink-0 font-medium tabular-nums text-gold">
                    {{ price(item) }}
                  </span>
                </div>
                @if (item.description) {
                  <p class="mt-2 text-sm leading-relaxed text-ink-soft">{{ item.description }}</p>
                }
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `
})
export class MenuGrid {
  readonly items = input.required<MenuItem[]>();

  protected readonly sections = computed(() => groupMenu(this.items()));

  protected price(item: MenuItem): string {
    return formatChf(item.priceCents);
  }
}
