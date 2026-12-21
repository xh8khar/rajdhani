import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "@/lib/errors";
import { buildRooms } from "@/lib/rooms";
import { readData, updateData } from "@/lib/store";
import type { Booking, HistoryAction, HistoryChange } from "@/lib/types";
import { asString, errorMessage, normalizeDate, parseCharge } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TEXT_FIELDS = [
  "roomNumber",
  "customerName",
  "idNumber",
  "phoneNumber",
  "address",
  "relation",
  "companion",
] as const;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const data = await readData();
    const booking = data.bookings.find((item) => item.id === id);
    if (!booking) throw new ApiError("Booking not found.", 404);
    return NextResponse.json({ booking });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return NextResponse.json({ error: errorMessage(error) }, { status });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as Record<string, unknown>;
    const action = asString(body.action);

    let result: Booking | null = null;
    const now = new Date().toISOString();

    const next = await updateData((data) => {
      const index = data.bookings.findIndex((item) => item.id === id);
      if (index === -1) throw new ApiError("Booking not found.", 404);

      const current = data.bookings[index];
      const changes: HistoryChange[] = [];
      const patch: Partial<Booking> = {};

      const pushChange = (field: string, from: string | null, to: string | null) => {
        if ((from ?? "") !== (to ?? "")) changes.push({ field, from, to });
      };

      if (action === "check-out") {
        if (current.status === "checked-out") {
          throw new ApiError("Booking is already checked out.", 400);
        }
        const out = normalizeDate(body.checkOutTime) ?? now;
        pushChange("status", current.status, "checked-out");
        pushChange("checkOutTime", current.checkOutTime, out);
        patch.status = "checked-out";
        patch.checkOutTime = out;
      } else {
        for (const field of TEXT_FIELDS) {
          if (field in body) {
            const value = asString(body[field]);
            pushChange(field, current[field], value);
            patch[field] = value;
          }
        }

        if ("roomCharge" in body) {
          const value = parseCharge(body.roomCharge);
          pushChange(
            "roomCharge",
            String(current.roomCharge ?? 0),
            String(value),
          );
          patch.roomCharge = value;
        }

        if ("checkInTime" in body) {
          const value = normalizeDate(body.checkInTime);
          if (!value) throw new ApiError("Check-in time is invalid.", 400);
          pushChange("checkInTime", current.checkInTime, value);
          patch.checkInTime = value;
        }

        if ("checkOutTime" in body) {
          const value = normalizeDate(body.checkOutTime);
          pushChange("checkOutTime", current.checkOutTime, value);
          patch.checkOutTime = value;
        }

        if ("status" in body) {
          const value = body.status;
          if (value !== "checked-in" && value !== "checked-out") {
            throw new ApiError("Invalid status.", 400);
          }
          pushChange("status", current.status, value);
          patch.status = value;
        }
      }

      const merged: Booking = { ...current, ...patch };

      if (
        !merged.roomNumber ||
        !merged.customerName ||
        !merged.idNumber ||
        !merged.phoneNumber ||
        !merged.relation
      ) {
        throw new ApiError(
          "Room number, customer name, ID number, phone number and relation cannot be empty.",
          400,
        );
      }

      // A checked-out booking must always have a checkout time.
      if (merged.status === "checked-out" && !merged.checkOutTime) {
        pushChange("checkOutTime", current.checkOutTime, now);
        patch.checkOutTime = now;
        merged.checkOutTime = now;
      }

      const becomingActive =
        merged.status === "checked-in" &&
        (current.status !== "checked-in" ||
          (patch.roomNumber !== undefined &&
            patch.roomNumber !== current.roomNumber));

      if (becomingActive) {
        const occupied = data.bookings.find(
          (item) =>
            item.id !== current.id &&
            item.roomNumber === merged.roomNumber &&
            item.status === "checked-in",
        );
        if (occupied) {
          throw new ApiError(`Room ${merged.roomNumber} is currently occupied.`, 409);
        }
      }

      if (changes.length === 0) {
        result = current;
        return data;
      }

      const historyAction: HistoryAction =
        current.status === "checked-in" && merged.status === "checked-out"
          ? "checked-out"
          : "updated";

      const updated: Booking = {
        ...merged,
        updatedAt: now,
        history: [...current.history, { at: now, action: historyAction, changes }],
      };

      const bookings = [...data.bookings];
      bookings[index] = updated;
      result = updated;
      return { ...data, bookings };
    }, `Update booking ${id}`);

    return NextResponse.json({ booking: result, rooms: buildRooms(next.bookings) });
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return NextResponse.json({ error: errorMessage(error) }, { status });
  }
}
