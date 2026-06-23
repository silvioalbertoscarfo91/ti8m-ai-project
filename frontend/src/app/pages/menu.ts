import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslocoDirective } from '@jsverse/transloco';
import { MenuApi } from '../menu/menu-api';
import { MenuGrid } from '../menu/menu-grid';
import { MenuItem } from '../menu/menu.models';
import { problemDetailsToTranslocoKey } from '../core/error-mapper';

type LoadState = 'loading' | 'loaded' | 'error';

/** Menu page: fetches the menu, renders the grid, surfaces load errors via the shared mapper. */
@Component({
  selector: 'app-menu',
  imports: [TranslocoDirective, MenuGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-6xl px-4 py-12 sm:px-6" *transloco="let t">
      <h1 class="text-3xl font-semibold text-ink sm:text-4xl">{{ t('menu.title') }}</h1>

      @switch (state()) {
        @case ('loading') {
          <p class="mt-8 text-sm uppercase tracking-[0.18em] text-ink-soft">{{ t('menu.loading') }}</p>
        }
        @case ('error') {
          <p role="alert" class="mt-8 rounded-md border border-line bg-muted p-4 text-ink">
            {{ t(errorKey()) }}
          </p>
        }
        @case ('loaded') {
          <div class="mt-10">
            <app-menu-grid [items]="items()" />
          </div>
        }
      }
    </section>
  `
})
export class Menu {
  private readonly api = inject(MenuApi);

  protected readonly state = signal<LoadState>('loading');
  protected readonly items = signal<MenuItem[]>([]);
  protected readonly errorKey = signal('errors.generic');

  constructor() {
    this.api.getMenu().subscribe({
      next: (items) => {
        this.items.set(items);
        this.state.set('loaded');
      },
      error: (err: HttpErrorResponse) => {
        this.errorKey.set(problemDetailsToTranslocoKey(err.error));
        this.state.set('error');
      }
    });
  }
}
