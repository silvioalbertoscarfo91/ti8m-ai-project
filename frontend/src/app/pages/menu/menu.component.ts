import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslocoDirective } from '@jsverse/transloco';
import { MenuApi } from '../../menu/menu-api';
import { MenuGridComponent } from '../../menu/menu-grid/menu-grid.component';
import { MenuItem } from '../../menu/menu.models';
import { problemDetailsToTranslocoKey } from '../../core/error-mapper';

type LoadState = 'loading' | 'loaded' | 'error';

/** Menu page: fetches the menu, renders the grid, surfaces load errors via the shared mapper. */
@Component({
  selector: 'app-menu',
  imports: [TranslocoDirective, MenuGridComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './menu.component.html'
})
export class MenuComponent {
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
