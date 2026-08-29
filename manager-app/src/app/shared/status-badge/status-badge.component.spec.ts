import { TestBed } from '@angular/core/testing';
import { describe, expect, it, afterEach } from 'vitest';
import { StatusBadgeComponent } from './status-badge.component';
import { OrderStatus } from '../../models/order.model';
import { getTranslocoTestingModule } from '../../../testing/transloco-testing';

const STATUS_TEXT: Record<OrderStatus, string> = {
  ORDERED: 'Ordered',
  PREPARING: 'Preparing',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled'
};

const CLASS_FRAGMENT: Record<OrderStatus, string> = {
  ORDERED: 'warning',
  PREPARING: 'warning',
  DELIVERED: 'success',
  CANCELLED: 'danger'
};

function render(status: OrderStatus): HTMLElement {
  TestBed.configureTestingModule({
    imports: [StatusBadgeComponent, getTranslocoTestingModule()]
  });
  const fixture = TestBed.createComponent(StatusBadgeComponent);
  fixture.componentRef.setInput('status', status);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const badge = host.querySelector('span') as HTMLElement;
  expect(badge, 'status badge span not found').not.toBeNull();
  return badge;
}

describe('StatusBadgeComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it.each<OrderStatus>(['ORDERED', 'PREPARING', 'DELIVERED', 'CANCELLED'])(
    '%s renders its own translation key and CSS class',
    (status) => {
      const badge = render(status);
      expect(badge.textContent?.trim()).toBe(STATUS_TEXT[status]);
      expect(badge.className).toContain(CLASS_FRAGMENT[status]);
    }
  );
});
