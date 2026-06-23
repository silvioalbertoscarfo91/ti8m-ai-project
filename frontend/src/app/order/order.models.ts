/** Order domain types — fields mirror `POST/GET /api/orders` (task 07 interface contract). */

export interface OrderItemRequest {
  dishId: number;
  quantity: number;
}

export interface CreateOrderRequest {
  tableId: number;
  reservationPublicId?: string;
  partySize: number;
  items: OrderItemRequest[];
  notes?: string;
}

export interface OrderLine {
  dishId: number;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface InvoicePreview {
  lines: OrderLine[];
  netCents: number;
  vatCents: number;
  totalCents: number;
}

export interface OrderResponse {
  orderId: number;
  publicId: string;
  status: string;
  lines: OrderLine[];
  totalCents: number;
  netCents: number;
  vatCents: number;
  /** Transloco key, present only within the last 15 min of a linked reservation. */
  reservationReminder?: string;
  invoicePreview: InvoicePreview;
}
