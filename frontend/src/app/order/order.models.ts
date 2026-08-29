/** Order domain types — fields mirror `POST/GET /api/orders` (task 07 interface contract). */

export interface OrderItemRequest {
  dishId: number;
  quantity: number;
}

/** Request for `POST /api/orders/session` (task 02 contract). `tableId` is the printed number. */
export interface OpenSessionRequest {
  tableId: number;
  code: string;
}

/** Opened ordering session returned by `POST /api/orders/session`. */
export interface OrderSession {
  reservationPublicId: string;
  tableNumber: number;
  /** ISO-8601 with offset; the session is valid until this instant (slot end). */
  validUntil: string;
}

export interface CreateOrderRequest {
  /** The validated dining session; table + party size are derived from it on the BE (task 03). */
  reservationPublicId: string;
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
