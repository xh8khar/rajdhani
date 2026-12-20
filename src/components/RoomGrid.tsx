"use client";

import type { RoomInfo } from "@/lib/types";
import { formatTime } from "@/lib/utils";

interface RoomGridProps {
  rooms: RoomInfo[];
  onSelectRoom: (roomNumber: string) => void;
}

export default function RoomGrid({ rooms, onSelectRoom }: RoomGridProps) {
  if (rooms.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
        No rooms configured. Set the ROOMS environment variable or add a
        booking.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
      {rooms.map((room) => {
        const tone = room.overdue ? "amber" : room.occupied ? "rose" : "emerald";
        const cardClass =
          tone === "amber"
            ? "border-amber-300 bg-amber-50/60 hover:border-amber-400"
            : tone === "rose"
              ? "border-rose-200 bg-rose-50/40 hover:border-rose-300"
              : "border-emerald-200 bg-white hover:border-emerald-300";
        const dotClass =
          tone === "amber"
            ? "bg-amber-500"
            : tone === "rose"
              ? "bg-rose-500"
              : "bg-emerald-500";
        const labelClass =
          tone === "amber"
            ? "text-amber-700"
            : tone === "rose"
              ? "text-rose-600"
              : "text-emerald-600";
        const label = room.overdue
          ? "Overdue"
          : room.occupied
            ? "Occupied"
            : "Available";

        return (
          <button
            key={room.roomNumber}
            type="button"
            onClick={() => onSelectRoom(room.roomNumber)}
            title={
              room.occupied
                ? `${room.guestName ?? "Guest"} — click to view bookings`
                : "Available — click to view bookings"
            }
            className={`rounded-xl border p-3 text-left shadow-sm transition hover:shadow-md ${cardClass}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900">
                {room.roomNumber}
              </span>
              <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
            </div>
            <p
              className={`mt-1 text-[11px] font-semibold uppercase tracking-wide ${labelClass}`}
            >
              {label}
            </p>
            {room.occupied ? (
              <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                <p className="truncate font-medium text-slate-800">
                  {room.guestName}
                </p>
                {room.checkOutTime ? (
                  <p className="truncate">
                    Out: {formatTime(room.checkOutTime)}
                  </p>
                ) : (
                  <p className="text-slate-400">No checkout set</p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">Ready for check-in</p>
            )}
          </button>
        );
      })}
    </div>
  );
}
