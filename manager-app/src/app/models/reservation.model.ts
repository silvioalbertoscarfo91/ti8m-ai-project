export type ReservationStatus = 'CONFIRMED' | 'CANCELLED';

export interface ReservationDetail {
  id: number;
  name: string;
  partySize: number;
  phone: string;
  code: string;
  start: string;
  end: string;
  status: ReservationStatus;
}

export interface ManagerReservation {
  tableId: number;
  tableNumber: number;
  capacity: number;
  area: string;
  reservation: ReservationDetail;
}

export interface TableGroup {
  tableId: number;
  tableNumber: number;
  capacity: number;
  area: string;
  reservations: ReservationDetail[];
}

export interface TimeGap {
  from: string;
  to: string;
}

export interface FreeTable {
  tableId: number;
  tableNumber: number;
  capacity: number;
  area: string;
  freeGaps: TimeGap[];
}
