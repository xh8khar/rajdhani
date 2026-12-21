export type BookingStatus = "checked-in" | "checked-out";

export type HistoryAction = "created" | "updated" | "checked-out";

export interface HistoryChange {
  field: string;
  from: string | null;
  to: string | null;
}

export interface HistoryEntry {
  at: string;
  action: HistoryAction;
  note?: string;
  changes?: HistoryChange[];
}

export interface Booking {
  id: string;
  roomNumber: string;
  customerName: string;
  idNumber: string;
  phoneNumber: string;
  address: string;
  relation: string;
  companion: string;
  roomCharge: number;
  checkInTime: string;
  checkOutTime: string | null;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  history: HistoryEntry[];
}

export interface DataFile {
  bookings: Booking[];
}

export interface RoomInfo {
  roomNumber: string;
  occupied: boolean;
  overdue: boolean;
  guestName: string | null;
  companion: string | null;
  checkInTime: string | null;
  checkOutTime: string | null;
}

export interface BookingMutationResult {
  booking: Booking;
  rooms: RoomInfo[];
}
