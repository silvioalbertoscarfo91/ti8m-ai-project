import { computed, Injectable, signal } from '@angular/core';
import { MenuItem } from '../menu/menu.models';

/** One cart row per dish. Quantity is adjusted with the +/- stepper. */
export interface CartLine {
  item: MenuItem;
  quantity: number;
}

/**
 * Signal-based cart. The total is display-only — the backend recomputes the
 * authoritative total on submit. One row per dish (adding a dish again just
 * increments its quantity).
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly _lines = signal<CartLine[]>([]);

  readonly lines = this._lines.asReadonly();
  readonly totalCents = computed(() =>
    this._lines().reduce((sum, line) => sum + line.item.priceCents * line.quantity, 0)
  );
  readonly itemCount = computed(() =>
    this._lines().reduce((sum, line) => sum + line.quantity, 0)
  );
  readonly isEmpty = computed(() => this._lines().length === 0);

  quantityOf(dishId: number): number {
    return this._lines().find((line) => line.item.id === dishId)?.quantity ?? 0;
  }

  add(item: MenuItem): void {
    this._lines.update((lines) => {
      const existing = lines.find((line) => line.item.id === item.id);
      if (existing) {
        return lines.map((line) =>
          line.item.id === item.id ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [...lines, { item, quantity: 1 }];
    });
  }

  decrement(dishId: number): void {
    this._lines.update((lines) =>
      lines
        .map((line) => (line.item.id === dishId ? { ...line, quantity: line.quantity - 1 } : line))
        .filter((line) => line.quantity > 0)
    );
  }

  remove(dishId: number): void {
    this._lines.update((lines) => lines.filter((line) => line.item.id !== dishId));
  }

  clear(): void {
    this._lines.set([]);
  }
}
