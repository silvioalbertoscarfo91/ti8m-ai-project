import { TestBed, ComponentFixture } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { Order } from './order';
import { MenuApi } from '../menu/menu-api';
import { MenuItem } from '../menu/menu.models';
import { OrderApi } from '../order/order-api';
import { OrderResponse } from '../order/order.models';
import { CartStore } from '../order/cart-store';
import { getTranslocoTestingModule } from '../../testing/transloco-testing';

const MENU: MenuItem[] = [
  { id: 3, name: 'Espresso', description: '', category: 'DRINK', priceCents: 450, vatRateBp: 810, available: true },
  { id: 1, name: 'Risotto', description: '', category: 'MAIN', priceCents: 2450, vatRateBp: 810, available: true }
];

const RESPONSE: OrderResponse = {
  orderId: 7,
  publicId: 'pub-1',
  status: 'PLACED',
  lines: [{ dishId: 3, name: 'Espresso', quantity: 2, unitPriceCents: 450, lineTotalCents: 900 }],
  totalCents: 900,
  netCents: 833,
  vatCents: 67,
  invoicePreview: {
    lines: [{ dishId: 3, name: 'Espresso', quantity: 2, unitPriceCents: 450, lineTotalCents: 900 }],
    netCents: 833,
    vatCents: 67,
    totalCents: 900
  }
};

interface SetupOpts {
  params?: Record<string, string>;
  place?: () => Observable<OrderResponse>;
  get?: () => Observable<OrderResponse>;
}

async function setup(opts: SetupOpts = {}): Promise<ComponentFixture<Order>> {
  const route = { queryParamMap: of(convertToParamMap(opts.params ?? {})) };
  const menuApi = { getMenu: () => of(MENU) };
  const orderApi = {
    placeOrder: opts.place ?? (() => of(RESPONSE)),
    getOrder: opts.get ?? (() => of(RESPONSE))
  };

  TestBed.configureTestingModule({
    imports: [Order, getTranslocoTestingModule()],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: route },
      { provide: MenuApi, useValue: menuApi },
      { provide: OrderApi, useValue: orderApi }
    ]
  });
  TestBed.inject(CartStore).clear();

  const fixture = TestBed.createComponent(Order);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

function el(fixture: ComponentFixture<Order>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

describe('Order', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('pre-sets the table from the QR query param and hides the manual field', async () => {
    const fixture = await setup({ params: { table: '12' } });
    const dom = el(fixture);
    expect(dom.querySelector('[data-testid="table-label"]')?.textContent).toContain('12');
    expect(dom.querySelector('[data-testid="manual-table"]')).toBeNull();
  });

  it('shows the manual table field when no table query param is present', async () => {
    const fixture = await setup({ params: {} });
    expect(el(fixture).querySelector('[data-testid="manual-table"]')).not.toBeNull();
  });

  it('merges the same dish into one cart row and updates the display total', async () => {
    const fixture = await setup({ params: { table: '5' } });
    const dom = el(fixture);

    const addEspresso = dom.querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement;
    addEspresso.click();
    addEspresso.click();
    fixture.detectChanges();

    expect(dom.querySelector('[data-testid="qty-3"]')?.textContent?.trim()).toBe('2');
    expect(dom.querySelector('[data-testid="cart-total"]')?.textContent).toContain('CHF 9.00');
  });

  it('submits and renders the confirmation + invoice from BE values', async () => {
    const fixture = await setup({ params: { table: '5' } });
    const dom = el(fixture);
    (dom.querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    (dom.querySelector('[data-testid="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(dom.querySelector('[data-testid="confirm-total"]')?.textContent).toContain('CHF 9.00');
    expect(dom.textContent).toContain('Order #7');
    expect(dom.textContent).toContain('Espresso');
  });

  it('renders the reservation reminder when present', async () => {
    const withReminder: OrderResponse = { ...RESPONSE, reservationReminder: 'order.reservationReminder' };
    const fixture = await setup({ params: { order: 'pub-1' }, get: () => of(withReminder) });
    const reminder = el(fixture).querySelector('[data-testid="reminder"]');
    expect(reminder).not.toBeNull();
    expect(reminder?.textContent).toContain('friendly note');
  });

  it('omits the reminder for a walk-in order', async () => {
    const fixture = await setup({ params: { order: 'pub-1' }, get: () => of(RESPONSE) });
    expect(el(fixture).querySelector('[data-testid="reminder"]')).toBeNull();
  });

  it('shows a localized message when the backend rejects the order', async () => {
    const fixture = await setup({
      params: { table: '5' },
      place: () =>
        throwError(() => new HttpErrorResponse({ status: 422, error: { code: 'ITEM_UNAVAILABLE' } }))
    });
    const dom = el(fixture);
    (dom.querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (dom.querySelector('[data-testid="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(dom.querySelector('[data-testid="error"]')?.textContent).toContain('no longer available');
  });

  it('re-opens a placed order via the ?order= link', async () => {
    const fixture = await setup({ params: { order: 'pub-1' } });
    expect(el(fixture).querySelector('[data-testid="confirm-total"]')?.textContent).toContain('CHF 9.00');
    expect(el(fixture).textContent).toContain('Order #7');
  });
});
