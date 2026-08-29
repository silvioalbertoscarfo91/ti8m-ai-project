import { TestBed } from '@angular/core/testing';
import { describe, expect, it, afterEach } from 'vitest';
import { OrderCardComponent } from './order-card.component';
import { ManagerOrder } from '../../models/order.model';
import { OrdersService } from '../orders.service';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

const ORDER: ManagerOrder = {
  id: 7,
  tableNumber: 12,
  placedAt: '2026-06-23T12:00:00Z',
  status: 'ORDERED',
  lines: [{ dishName: 'Espresso', quantity: 2, unitPriceCents: 450, lineTotalCents: 900 }],
  totalCents: 900,
  netCents: 832,
  vatCents: 68
};

function render(order: ManagerOrder): HTMLElement {
  TestBed.configureTestingModule({
    imports: [OrderCardComponent, getTranslocoTestingModule()],
    providers: [{ provide: OrdersService, useValue: {} }]
  });
  const fixture = TestBed.createComponent(OrderCardComponent);
  fixture.componentRef.setInput('order', order);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('OrderCardComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders the order table number in the heading', () => {
    const el = render(ORDER);
    const heading = el.querySelector('h3') as HTMLElement;
    expect(heading.textContent).toContain('Table 12');
  });

  it('renders each line item with its quantity and formatted line total', () => {
    const el = render(ORDER);
    const itemRows = Array.from(el.querySelectorAll('ul li'));
    expect(itemRows.length).toBe(1);
    expect(itemRows[0].textContent).toContain('2× Espresso');
    expect(itemRows[0].textContent).toContain('CHF 9.00');
  });

  it('renders the formatted order total', () => {
    const el = render(ORDER);
    const dl = el.querySelector('dl');
    expect(dl?.textContent).toContain('Total');
    expect(dl?.textContent).toContain('CHF 9.00');
  });
});
