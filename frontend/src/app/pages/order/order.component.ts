import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { TranslocoDirective } from '@jsverse/transloco';

import { formatChf } from '../../core/currency';
import { problemDetailsToTranslocoKey } from '../../core/error-mapper';
import { groupMenu } from '../../menu/menu-grouping';
import { MenuApi } from '../../menu/menu-api';
import { MenuItem } from '../../menu/menu.models';
import { CartStore } from '../../order/cart-store';
import { OrderApi } from '../../order/order-api';
import { OrderSessionStore } from '../../order/order-session-store';
import { CreateOrderRequest, OrderResponse } from '../../order/order.models';

function toPositiveInt(value: string | number | null): number | null {
  if (value == null) {
    return null;
  }
  const s = String(value).trim();
  if (!/^\d+$/.test(s)) {
    return null;
  }
  const n = Number(s);
  return n > 0 ? n : null;
}

@Component({
  selector: 'app-order',
  imports: [TranslocoDirective, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './order.component.html'
})
export class OrderComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderApi = inject(OrderApi);
  private readonly menuApi = inject(MenuApi);
  protected readonly cart = inject(CartStore);
  protected readonly session = inject(OrderSessionStore);

  private readonly queryTable = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('table'))),
    { initialValue: null }
  );
  private readonly orderParam = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('order'))),
    { initialValue: null }
  );

  // Session dialog state. The table <input type="number"> emits a number via ngModel, the QR
  // prefill emits a string — accept both.
  protected readonly dialogTable = signal<string | number>('');
  protected readonly dialogCode = signal<string>('');
  protected readonly dialogError = signal<string | null>(null);
  protected readonly starting = signal(false);

  // Cart / submit state.
  protected readonly notes = signal<string>('');
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly confirmation = signal<OrderResponse | null>(null);
  private reopenRequested = false;
  private tablePrefilled = false;

  private readonly menu = toSignal(
    this.menuApi.getMenu().pipe(catchError(() => of([] as MenuItem[]))),
    { initialValue: [] as MenuItem[] }
  );
  protected readonly sections = computed(() => groupMenu(this.menu()));

  protected readonly canStart = computed(
    () => toPositiveInt(this.dialogTable()) != null && /^\d{4}$/.test(this.dialogCode().trim()) && !this.starting()
  );
  // BUG-1 root cause: the previous Place-Order predicate also required a `partySize >= 1` signal that
  // could be cleared to null via the (now-removed) party-size number input, leaving the button
  // permanently disabled. Enablement now depends only on a valid session, a non-empty cart and no
  // in-flight submit — no field that can silently invalidate it.
  protected readonly canSubmit = computed(
    () => this.session.isActive() && !this.cart.isEmpty() && !this.submitting()
  );

  constructor() {
    // QR deep-link `?table=N` prefills the dialog's table field.
    effect(() => {
      const q = this.queryTable();
      if (q && !this.tablePrefilled) {
        this.tablePrefilled = true;
        this.dialogTable.set(q);
      }
    });

    // Re-open a previously placed order via `?order=<publicId>`.
    effect(() => {
      const id = this.orderParam();
      if (id && !this.reopenRequested && !this.confirmation()) {
        this.reopenRequested = true;
        this.orderApi.getOrder(id).subscribe({
          next: (order) => this.confirmation.set(order),
          error: (err) => this.errorKey.set(problemDetailsToTranslocoKey(err?.error))
        });
      }
    });
  }

  protected money(cents: number): string {
    return formatChf(cents);
  }

  protected startOrdering(): void {
    const tableId = toPositiveInt(this.dialogTable());
    if (tableId == null || !/^\d{4}$/.test(this.dialogCode().trim())) {
      return;
    }
    this.dialogError.set(null);
    this.starting.set(true);
    this.orderApi.openSession({ tableId, code: this.dialogCode().trim() }).subscribe({
      next: (session) => {
        this.starting.set(false);
        this.session.set(session);
      },
      error: (err) => {
        this.starting.set(false);
        this.dialogError.set(problemDetailsToTranslocoKey(err?.error));
      }
    });
  }

  protected place(): void {
    const active = this.session.session();
    if (active == null || this.cart.isEmpty()) {
      return;
    }
    this.errorKey.set(null);
    this.submitting.set(true);

    const request: CreateOrderRequest = {
      reservationPublicId: active.reservationPublicId,
      items: this.cart.lines().map((line) => ({ dishId: line.item.id, quantity: line.quantity }))
    };
    if (this.notes().trim()) {
      request.notes = this.notes().trim();
    }

    this.orderApi.placeOrder(request).subscribe({
      next: (order) => {
        this.submitting.set(false);
        this.confirmation.set(order);
        this.cart.clear();
        void this.router.navigate([], {
          queryParams: { order: order.publicId },
          queryParamsHandling: 'merge'
        });
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorKey.set(problemDetailsToTranslocoKey(err?.error));
      }
    });
  }
}
