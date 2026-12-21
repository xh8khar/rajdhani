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
      <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        No rooms configured. Set the ROOMS environment variable or add a
        booking.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-6">
      {rooms.map((room) => {
        const tone = room.overdue ? "amber" : room.occupied ? "rose" : "emerald";
        const cardClass =
          tone === "amber"
            ? "border-amber-200 bg-gradient-to-br from-amber-50 to-white hover:border-amber-300"
            : tone === "rose"
              ? "border-rose-200 bg-gradient-to-br from-rose-50 to-white hover:border-rose-300"
              : "border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md";
        const pillClass =
          tone === "amber"
            ? "bg-amber-100 text-amber-700"
            : tone === "rose"
              ? "bg-rose-100 text-rose-700"
              : "bg-emerald-100 text-emerald-700";
        const dotClass =
          tone === "amber"
            ? "bg-amber-500"
            : tone === "rose"
              ? "bg-rose-500"
              : "bg-emerald-500";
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
            className={`group flex flex-col rounded-xl border p-3 text-left shadow-sm transition-all duration-150 active:scale-[0.98] sm:p-3.5 ${cardClass}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {room.roomNumber}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide sm:px-2 sm:text-[10px] ${pillClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                {label}
              </span>
            </div>

            {room.occupied ? (
              <div className="mt-2 min-w-0 space-y-0.5">
                <p className="truncate text-xs font-semibold text-slate-800 sm:text-[13px]">
                  {room.guestName || "—"}
                </p>
                {room.companion ? (
                  <p className="truncate text-[11px] text-slate-500">
                    + {room.companion}
                  </p>
                ) : null}
                <p className="truncate pt-0.5 text-[11px] text-slate-500">
                  {room.checkOutTime
                    ? `Out: ${formatTime(room.checkOutTime)}`
                    : "No checkout set"}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-slate-400">
                Ready for check-in
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}
