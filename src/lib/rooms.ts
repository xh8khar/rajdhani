import { BASE_ROOMS } from "./config";
import type { Booking, RoomInfo } from "./types";
import { isOverdue, naturalCompare } from "./utils";

export function allRoomNumbers(bookings: Booking[]): string[] {
  const rooms = new Set(BASE_ROOMS);
  for (const booking of bookings) {
    if (booking.roomNumber) rooms.add(booking.roomNumber);
  }
  return Array.from(rooms).sort(naturalCompare);
}

export function activeBookingForRoom(
  bookings: Booking[],
  roomNumber: string,
): Booking | null {
  return (
    bookings.find(
      (booking) =>
        booking.roomNumber === roomNumber && booking.status === "checked-in",
    ) ?? null
  );
}

export function buildRooms(bookings: Booking[]): RoomInfo[] {
  return allRoomNumbers(bookings).map((roomNumber) => {
    const active = activeBookingForRoom(bookings, roomNumber);
    return {
      roomNumber,
      occupied: Boolean(active),
      overdue: active ? isOverdue(active) : false,
      guestName: active?.customerName ?? null,
      companion: active?.companion ?? null,
      checkInTime: active?.checkInTime ?? null,
      checkOutTime: active?.checkOutTime ?? null,
    };
  });
}
