import { TestBed, ComponentFixture } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrderComponent } from './order.component';
import { MenuApi } from '../../menu/menu-api';
import { MenuItem } from '../../menu/menu.models';
import { OrderApi } from '../../order/order-api';
import { CreateOrderRequest, OrderResponse, OrderSession } from '../../order/order.models';
import { CartStore } from '../../order/cart-store';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

const MENU: MenuItem[] = [
  { id: 3, name: 'Espresso', description: '', category: 'DRINK', priceCents: 450, vatRateBp: 810, available: true }
];

const FUTURE = '2099-01-01T20:00:00+01:00';
const PAST = '2000-01-01T20:00:00+01:00';

const SESSION: OrderSession = { reservationPublicId: 'res-1', tableNumber: 5, validUntil: FUTURE };

const ORDER: OrderResponse = {
  orderId: 7,
  publicId: 'pub-1',
  status: 'ORDERED',
  lines: [{ dishId: 3, name: 'Espresso', quantity: 1, unitPriceCents: 450, lineTotalCents: 450 }],
  totalCents: 450,
  netCents: 416,
  vatCents: 34,
  invoicePreview: {
    lines: [{ dishId: 3, name: 'Espresso', quantity: 1, unitPriceCents: 450, lineTotalCents: 450 }],
    netCents: 416,
    vatCents: 34,
    totalCents: 450
  }
};

interface SetupOpts {
  params?: Record<string, string>;
  stored?: OrderSession;
  openSession?: () => Observable<OrderSession>;
  place?: (req?: CreateOrderRequest) => Observable<OrderResponse>;
  get?: () => Observable<OrderResponse>;
}

async function setup(opts: SetupOpts = {}): Promise<ComponentFixture<OrderComponent>> {
  if (opts.stored) {
    localStorage.setItem('order-session', JSON.stringify(opts.stored));
  }
  const route = { queryParamMap: of(convertToParamMap(opts.params ?? {})) };
  const menuApi = { getMenu: () => of(MENU) };
  const orderApi = {
    openSession: opts.openSession ?? (() => of(SESSION)),
    placeOrder: opts.place ?? (() => of(ORDER)),
    getOrder: opts.get ?? (() => of(ORDER))
  };

  TestBed.configureTestingModule({
    imports: [OrderComponent, getTranslocoTestingModule()],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: route },
      { provide: MenuApi, useValue: menuApi },
      { provide: OrderApi, useValue: orderApi }
    ]
  });
  TestBed.inject(CartStore).clear();

  const fixture = TestBed.createComponent(OrderComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  return fixture;
}

function dom(fixture: ComponentFixture<OrderComponent>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

describe('OrderComponent (session gate)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('shows the table+code dialog (not the menu) with no session', async () => {
    const el = dom(await setup({ params: {} }));
    expect(el.querySelector('[data-testid="session-dialog"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="menu"]')).toBeNull();
  });

  it('prefills the table field from the QR ?table param', async () => {
    const el = dom(await setup({ params: { table: '12' } }));
    const input = el.querySelector('[data-testid="session-table"]') as HTMLInputElement;
    expect(input.value).toBe('12');
  });

  it('enables Start ordering when the number input yields a number (not a string)', async () => {
    const fixture = await setup({ params: {} });
    const cmp = fixture.componentInstance as unknown as {
      dialogTable: { set: (v: number) => void };
      dialogCode: { set: (v: string) => void };
    };
    cmp.dialogTable.set(12); // <input type="number"> emits a number via ngModel
    cmp.dialogCode.set('1234');
    fixture.detectChanges();
    expect((dom(fixture).querySelector('[data-testid="start"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('reveals the menu and stores the session on successful start', async () => {
    const fixture = await setup({ params: {} });
    const cmp = fixture.componentInstance as unknown as {
      dialogTable: { set: (v: string) => void };
      dialogCode: { set: (v: string) => void };
    };
    cmp.dialogTable.set('5');
    cmp.dialogCode.set('1234');
    fixture.detectChanges();

    (dom(fixture).querySelector('[data-testid="start"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(dom(fixture).querySelector('[data-testid="menu"]')).not.toBeNull();
    expect(dom(fixture).textContent).toContain('Espresso');
    expect(JSON.parse(localStorage.getItem('order-session') ?? 'null').reservationPublicId).toBe('res-1');
  });

  it('shows an inline localized error and keeps the menu hidden on INVALID_CODE', async () => {
    const fixture = await setup({
      params: {},
      openSession: () =>
        throwError(() => new HttpErrorResponse({ status: 422, error: { code: 'INVALID_CODE' } }))
    });
    const cmp = fixture.componentInstance as unknown as {
      dialogTable: { set: (v: string) => void };
      dialogCode: { set: (v: string) => void };
    };
    cmp.dialogTable.set('5');
    cmp.dialogCode.set('0000');
    fixture.detectChanges();
    (dom(fixture).querySelector('[data-testid="start"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(dom(fixture).querySelector('[data-testid="session-error"]')?.textContent).toContain("doesn't match");
    expect(dom(fixture).querySelector('[data-testid="menu"]')).toBeNull();
  });

  it('restores a stored session with a future validUntil (no dialog)', async () => {
    const el = dom(await setup({ stored: SESSION }));
    expect(el.querySelector('[data-testid="menu"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="session-dialog"]')).toBeNull();
  });

  it('re-shows the dialog for an expired stored session', async () => {
    const el = dom(await setup({ stored: { ...SESSION, validUntil: PAST } }));
    expect(el.querySelector('[data-testid="session-dialog"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="menu"]')).toBeNull();
  });

  it('with an active session, adding a dish and submitting renders the confirmation', async () => {
    const fixture = await setup({ stored: SESSION });
    const add = dom(fixture).querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement;
    add.click();
    fixture.detectChanges();
    expect(dom(fixture).querySelector('[data-testid="cart-total"]')?.textContent).toContain('CHF 4.50');

    (dom(fixture).querySelector('[data-testid="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(dom(fixture).querySelector('[data-testid="confirm-total"]')?.textContent).toContain('CHF 4.50');
    expect(dom(fixture).textContent).toContain('Order #7');
  });

  it('re-opens a placed order via the ?order= link regardless of session', async () => {
    const el = dom(await setup({ params: { order: 'pub-1' } }));
    expect(el.querySelector('[data-testid="confirm-total"]')?.textContent).toContain('CHF 4.50');
  });

  // BUG-1/2/3: Place-Order enablement.
  it('shows no Place Order button without a session', async () => {
    const el = dom(await setup({ params: {} }));
    expect(el.querySelector('[data-testid="submit"]')).toBeNull();
  });

  it('disables Place Order with an active session but an empty cart', async () => {
    const el = dom(await setup({ stored: SESSION }));
    expect((el.querySelector('[data-testid="submit"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it('enables Place Order with a session and at least one item', async () => {
    const fixture = await setup({ stored: SESSION });
    (dom(fixture).querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect((dom(fixture).querySelector('[data-testid="submit"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('reads the table read-only from the session (no manual table or party-size input)', async () => {
    const el = dom(await setup({ stored: SESSION }));
    expect(el.querySelector('[data-testid="session-table-label"]')?.textContent).toContain('5');
    expect(el.querySelector('[data-testid="manual-table"]')).toBeNull();
  });

  it('submits { reservationPublicId, items } with no tableId/partySize', async () => {
    let captured: CreateOrderRequest | undefined;
    const fixture = await setup({
      stored: SESSION,
      place: (req) => {
        captured = req;
        return of(ORDER);
      }
    });
    (dom(fixture).querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (dom(fixture).querySelector('[data-testid="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(captured?.reservationPublicId).toBe('res-1');
    expect(captured?.items).toEqual([{ dishId: 3, quantity: 1 }]);
    expect(captured as unknown as Record<string, unknown>).not.toHaveProperty('tableId');
    expect(captured as unknown as Record<string, unknown>).not.toHaveProperty('partySize');
  });

  it('renders a localized message when the backend rejects with RESERVATION_EXPIRED', async () => {
    const fixture = await setup({
      stored: SESSION,
      place: () =>
        throwError(() => new HttpErrorResponse({ status: 422, error: { code: 'RESERVATION_EXPIRED' } }))
    });
    (dom(fixture).querySelector('[aria-label="Add one Espresso"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (dom(fixture).querySelector('[data-testid="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(dom(fixture).querySelector('[data-testid="error"]')?.textContent).toContain("isn't active");
  });
});
