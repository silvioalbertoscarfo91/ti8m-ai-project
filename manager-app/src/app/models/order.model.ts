export type OrderStatus = 'ORDERED' | 'PREPARING' | 'DELIVERED' | 'CANCELLED';

export interface OrderLine {
  dishName: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface OrderReservationRef {
  name: string;
  code: string;
}

export interface ManagerOrder {
  id: number;
  tableNumber: number;
  placedAt: string;
  status: OrderStatus;
  lines: OrderLine[];
  totalCents: number;
  netCents: number;
  vatCents: number;
  notes?: string;
  reservation?: OrderReservationRef;
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
}

/**
 * FE mirror of the backend `allowedNext` map. Drives which advance buttons
 * an order card may render. Keep in sync with the backend transition rules.
 */
export const orderStatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  ORDERED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: []
};

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'ORDERED',
  'PREPARING',
  'DELIVERED',
  'CANCELLED'
];
