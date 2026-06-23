import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { TranslocoDirective } from '@jsverse/transloco';

import { formatChf } from '../core/currency';
import { problemDetailsToTranslocoKey } from '../core/error-mapper';
import { groupMenu } from '../menu/menu-grouping';
import { MenuApi } from '../menu/menu-api';
import { MenuItem } from '../menu/menu.models';
import { CartStore } from '../order/cart-store';
import { OrderApi } from '../order/order-api';
import { CreateOrderRequest, OrderResponse } from '../order/order.models';

function toPositiveInt(value: string | null): number | null {
  if (value == null || !/^\d+$/.test(value.trim())) {
    return null;
  }
  const n = Number(value.trim());
  return n > 0 ? n : null;
}

@Component({
  selector: 'app-order',
  imports: [TranslocoDirective, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-6xl px-4 py-12 sm:px-6" *transloco="let t">
      <h1 class="text-3xl font-semibold text-ink sm:text-4xl">{{ t('pages.order.title') }}</h1>

      @if (confirmation(); as order) {
        <!-- Confirmation + invoice preview (rendered from BE-computed values) -->
        <div class="mt-8 rounded-lg border border-line bg-surface p-6">
          <h2 class="text-2xl font-semibold text-ink">{{ t('pages.order.confirmedTitle') }}</h2>
          <p class="mt-1 text-sm text-ink-soft">
            {{ t('pages.order.orderNumber', { id: order.orderId }) }} · {{ order.status }}
          </p>

          @if (order.reservationReminder) {
            <p class="mt-4 rounded-md bg-gold/10 px-4 py-3 text-sm text-ink" data-testid="reminder">
              {{ t(order.reservationReminder) }}
            </p>
          }

          <h3 class="mt-6 text-lg font-medium text-ink">{{ t('pages.order.invoiceTitle') }}</h3>
          <ul role="list" class="mt-3 divide-y divide-line">
            @for (line of order.invoicePreview.lines; track line.dishId) {
              <li class="flex items-baseline justify-between gap-4 py-2 text-sm">
                <span class="text-ink">{{ line.quantity }}× {{ line.name }}</span>
                <span class="tabular-nums text-ink-soft">
                  {{ money(line.unitPriceCents) }} · {{ money(line.lineTotalCents) }}
                </span>
              </li>
            }
          </ul>
          <dl class="mt-4 space-y-1 text-sm">
            <div class="flex justify-between"><dt class="text-ink-soft">{{ t('pages.order.net') }}</dt><dd class="tabular-nums">{{ money(order.netCents) }}</dd></div>
            <div class="flex justify-between"><dt class="text-ink-soft">{{ t('pages.order.vat') }}</dt><dd class="tabular-nums">{{ money(order.vatCents) }}</dd></div>
            <div class="flex justify-between text-base font-semibold text-ink"><dt>{{ t('pages.order.total') }}</dt><dd class="tabular-nums" data-testid="confirm-total">{{ money(order.totalCents) }}</dd></div>
          </dl>
        </div>
      } @else {
        <!-- Table selection: QR deep-link pre-sets it; otherwise a manual field -->
        @if (hasQrTable()) {
          <p class="mt-2 text-base text-gold" data-testid="table-label">
            {{ t('pages.order.table', { table: effectiveTable() }) }}
          </p>
        } @else {
          <label class="mt-4 block max-w-xs">
            <span class="text-sm text-ink-soft">{{ t('pages.order.manualTableLabel') }}</span>
            <input
              type="number"
              min="1"
              data-testid="manual-table"
              class="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
              [ngModel]="manualTable()"
              (ngModelChange)="manualTable.set($event)"
              [attr.placeholder]="t('pages.order.manualTablePlaceholder')"
            />
          </label>
        }

        <div class="mt-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
          <!-- Menu with quantity steppers -->
          <div class="space-y-10">
            @for (section of sections(); track section.category) {
              <section [attr.aria-labelledby]="'cat-' + section.category">
                <h2 [id]="'cat-' + section.category" class="border-b border-line pb-2 text-xl font-semibold text-ink">
                  {{ t('menu.categories.' + section.category) }}
                </h2>
                <ul role="list" class="mt-4 space-y-3">
                  @for (item of section.items; track item.id) {
                    <li class="flex items-center justify-between gap-4 rounded-md border border-line bg-surface p-4">
                      <div>
                        <p class="font-medium text-ink">{{ item.name }}</p>
                        <p class="text-sm tabular-nums text-gold">{{ money(item.priceCents) }}</p>
                      </div>
                      <div class="flex items-center gap-2">
                        <button type="button" class="h-8 w-8 rounded-full border border-line text-ink"
                          [attr.aria-label]="t('pages.order.decrease', { name: item.name })"
                          (click)="cart.decrement(item.id)">−</button>
                        <span class="w-6 text-center tabular-nums" [attr.data-testid]="'qty-' + item.id">{{ cart.quantityOf(item.id) }}</span>
                        <button type="button" class="h-8 w-8 rounded-full border border-gold bg-gold/10 text-ink"
                          [attr.aria-label]="t('pages.order.increase', { name: item.name })"
                          (click)="cart.add(item)">+</button>
                      </div>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>

          <!-- Cart summary -->
          <aside class="h-max rounded-lg border border-line bg-surface p-5">
            <h2 class="text-lg font-semibold text-ink">{{ t('pages.order.cart') }}</h2>
            @if (cart.isEmpty()) {
              <p class="mt-3 text-sm text-ink-soft">{{ t('pages.order.cartEmpty') }}</p>
            } @else {
              <ul role="list" class="mt-3 divide-y divide-line">
                @for (line of cart.lines(); track line.item.id) {
                  <li class="flex items-baseline justify-between gap-3 py-2 text-sm">
                    <span class="text-ink">{{ line.quantity }}× {{ line.item.name }}</span>
                    <span class="tabular-nums text-ink-soft">{{ money(line.item.priceCents * line.quantity) }}</span>
                  </li>
                }
              </ul>
              <p class="mt-3 flex justify-between text-base font-semibold text-ink">
                <span>{{ t('pages.order.total') }}</span>
                <span class="tabular-nums" data-testid="cart-total">{{ money(cart.totalCents()) }}</span>
              </p>
            }

            <label class="mt-4 block">
              <span class="text-sm text-ink-soft">{{ t('pages.order.partyLabel') }}</span>
              <input type="number" min="1" class="mt-1 w-24 rounded-md border border-line bg-surface px-3 py-2 text-ink"
                [ngModel]="partySize()" (ngModelChange)="partySize.set($event)" />
            </label>

            <label class="mt-4 block">
              <span class="text-sm text-ink-soft">{{ t('pages.order.notesLabel') }}</span>
              <textarea rows="2" maxlength="500" class="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
                [ngModel]="notes()" (ngModelChange)="notes.set($event)"></textarea>
            </label>

            @if (errorKey()) {
              <p class="mt-4 text-sm text-red-600" data-testid="error">{{ t(errorKey()!) }}</p>
            }

            <button type="button" data-testid="submit"
              class="mt-5 w-full rounded-md bg-gold px-4 py-2.5 font-medium text-ink disabled:opacity-50"
              [disabled]="!canSubmit()" (click)="place()">
              {{ submitting() ? t('pages.order.submitting') : t('pages.order.submit') }}
            </button>
          </aside>
        </div>
      }
    </section>
  `
})
export class Order {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderApi = inject(OrderApi);
  private readonly menuApi = inject(MenuApi);
  protected readonly cart = inject(CartStore);

  private readonly queryTable = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('table'))),
    { initialValue: null }
  );
  private readonly reservationPublicId = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('reservation'))),
    { initialValue: null }
  );
  private readonly orderParam = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('order'))),
    { initialValue: null }
  );

  protected readonly manualTable = signal<string>('');
  protected readonly partySize = signal<number>(2);
  protected readonly notes = signal<string>('');
  protected readonly submitting = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  protected readonly confirmation = signal<OrderResponse | null>(null);
  private reopenRequested = false;

  private readonly menu = toSignal(
    this.menuApi.getMenu().pipe(catchError(() => of([] as MenuItem[]))),
    { initialValue: [] as MenuItem[] }
  );
  protected readonly sections = computed(() => groupMenu(this.menu()));

  protected readonly hasQrTable = computed(() => toPositiveInt(this.queryTable()) != null);
  protected readonly effectiveTable = computed(() =>
    this.hasQrTable() ? toPositiveInt(this.queryTable()) : toPositiveInt(this.manualTable())
  );
  protected readonly canSubmit = computed(
    () => this.effectiveTable() != null && !this.cart.isEmpty() && this.partySize() >= 1 && !this.submitting()
  );

  constructor() {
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

  protected place(): void {
    const table = this.effectiveTable();
    if (table == null || this.cart.isEmpty()) {
      return;
    }
    this.errorKey.set(null);
    this.submitting.set(true);

    const request: CreateOrderRequest = {
      tableId: table,
      partySize: this.partySize(),
      items: this.cart.lines().map((line) => ({ dishId: line.item.id, quantity: line.quantity }))
    };
    const reservation = this.reservationPublicId();
    if (reservation) {
      request.reservationPublicId = reservation;
    }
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
