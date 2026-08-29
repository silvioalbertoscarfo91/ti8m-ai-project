import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { OrderStatusControlComponent } from './order-status-control.component';
import { OrdersService } from '../orders.service';
import { ManagerOrder, OrderStatus } from '../../models/order.model';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

function order(status: OrderStatus): ManagerOrder {
  return {
    id: 1,
    tableNumber: 5,
    placedAt: '2026-06-23T12:00:00Z',
    status,
    lines: [],
    totalCents: 0,
    netCents: 0,
    vatCents: 0
  };
}

function render(status: OrderStatus) {
  TestBed.configureTestingModule({
    imports: [OrderStatusControlComponent, getTranslocoTestingModule()],
    providers: [{ provide: OrdersService, useValue: {} }]
  });
  const fixture = TestBed.createComponent(OrderStatusControlComponent);
  fixture.componentRef.setInput('order', order(status));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim());
}

describe('OrderStatusControlComponent', () => {
  it('ORDERED shows Preparing + Cancelled only', () => {
    const labels = render('ORDERED');
    expect(labels).toEqual(['Mark Preparing', 'Mark Cancelled']);
  });

  it('PREPARING shows Delivered + Cancelled only', () => {
    const labels = render('PREPARING');
    expect(labels).toEqual(['Mark Delivered', 'Mark Cancelled']);
  });

  it('DELIVERED is terminal — no advance buttons', () => {
    expect(render('DELIVERED')).toEqual([]);
  });

  it('CANCELLED is terminal — no advance buttons', () => {
    expect(render('CANCELLED')).toEqual([]);
  });
});
