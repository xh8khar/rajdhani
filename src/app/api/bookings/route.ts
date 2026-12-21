import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "@/lib/errors";
import { activeBookingForRoom, buildRooms } from "@/lib/rooms";
import { readData, storageMode, updateData } from "@/lib/store";
import type { Booking, HistoryEntry } from "@/lib/types";
import { asString, dateKey, errorMessage, normalizeDate, parseCharge } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const data = await readData();
    const date = request.nextUrl.searchParams.get("date");
    const room = request.nextUrl.searchParams.get("room");

    let bookings = [...data.bookings];
    if (date) {
      bookings = bookings.filter((booking) => dateKey(booking.checkInTime) === date);
    }
    if (room) {
      bookings = bookings.filter((booking) => booking.roomNumber === room);
    }

    bookings.sort(
      (a, b) => new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime(),
    );

    return NextResponse.json({ bookings, storage: storageMode() });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;

    const roomNumber = asString(body.roomNumber);
    const customerName = asString(body.customerName);
    const idNumber = asString(body.idNumber);
    const phoneNumber = asString(body.phoneNumber);
    const address = asString(body.address);
    const relation = asString(body.relation);
    const companion = asString(body.companion);
    const roomCharge = parseCharge(body.roomCharge);
    const checkInTime = normalizeDate(body.checkInTime);
    const checkOutTime = normalizeDate(body.checkOutTime);

    if (!roomNumber || !customerName || !idNumber || !phoneNumber || !relation || !checkInTime) {
      throw new ApiError(
        "Room number, customer name, ID number, phone number, relation and check-in time are required.",
        400,
      );
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    const status =
      checkOutTime && new Date(checkOutTime).getTime() <= Date.now()
        ? "checked-out"
        : "checked-in";

    const history: HistoryEntry[] = [
      { at: now, action: "created", note: `Checked in to room ${roomNumber}` },
    ];

    const booking: Booking = {
      id,
      roomNumber,
      customerName,
      idNumber,
      phoneNumber,
      address,
      relation,
      companion,
      roomCharge,
      checkInTime,
      checkOutTime,
      status,
      createdAt: now,
      updatedAt: now,
      history,
    };

    const next = await updateData((data) => {
      if (data.bookings.some((item) => item.id === id)) return data;

      if (status === "checked-in" && activeBookingForRoom(data.bookings, roomNumber)) {
        throw new ApiError(`Room ${roomNumber} is currently occupied.`, 409);
      }

      return { ...data, bookings: [...data.bookings, booking] };
    }, `Check-in: room ${roomNumber} - ${customerName}`);

    const saved = next.bookings.find((item) => item.id === id) ?? booking;
    return NextResponse.json(
      { booking: saved, rooms: buildRooms(next.bookings) },
      { status: 201 },
    );
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return NextResponse.json({ error: errorMessage(error) }, { status });
  }
}
