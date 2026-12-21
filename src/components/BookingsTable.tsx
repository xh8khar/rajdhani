"use client";

import type { Booking } from "@/lib/types";
import { formatCurrency, formatDateTime, isOverdue } from "@/lib/utils";
import { IconBed, IconEdit, IconLogout } from "./icons";

interface BookingsTableProps {
  bookings: Booking[];
  onEdit: (booking: Booking) => void;
  onCheckout: (booking: Booking) => void;
}

export default function BookingsTable({
  bookings,
  onEdit,
  onCheckout,
}: BookingsTableProps) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <IconBed />
        </span>
        <p className="text-sm font-medium text-slate-700">No bookings found</p>
        <p className="text-xs text-slate-500">
          Try changing the filters, or create a new check-in.
        </p>
      </div>
    );
  }

  return (
    <div className="thin-scroll overflow-x-auto">
      <table className="w-full min-w-[1120px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
            <th className="px-3 py-2.5 font-semibold">Room</th>
            <th className="px-3 py-2.5 font-semibold">Guest</th>
            <th className="px-3 py-2.5 font-semibold">Relation</th>
            <th className="px-3 py-2.5 font-semibold">ID Number</th>
            <th className="px-3 py-2.5 font-semibold">Phone</th>
            <th className="px-3 py-2.5 font-semibold">Room Charge</th>
            <th className="px-3 py-2.5 font-semibold">Check-In</th>
            <th className="px-3 py-2.5 font-semibold">Check-Out</th>
            <th className="px-3 py-2.5 font-semibold">Status</th>
            <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {bookings.map((booking) => {
            const overdue = isOverdue(booking);
            return (
              <tr
                key={booking.id}
                className="align-top transition hover:bg-slate-50/70"
              >
                <td className="px-3 py-3">
                  <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-slate-100 px-2 text-sm font-bold text-slate-700">
                    {booking.roomNumber}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <p className="font-semibold text-slate-900">
                    {booking.customerName}
                  </p>
                  {booking.companion ? (
                    <p className="mt-0.5 max-w-[180px] truncate text-xs text-slate-500">
                      Companion: {booking.companion}
                    </p>
                  ) : null}
                </td>
                <td className="px-3 py-3 text-slate-600">
                  {booking.relation || "—"}
                </td>
                <td className="px-3 py-3 text-slate-600">{booking.idNumber}</td>
                <td className="px-3 py-3 text-slate-600">
                  {booking.phoneNumber}
                </td>
                <td className="px-3 py-3 font-medium text-slate-700">
                  {formatCurrency(booking.roomCharge)}
                </td>
                <td className="px-3 py-3 text-slate-600">
                  {formatDateTime(booking.checkInTime)}
                </td>
                <td className="px-3 py-3 text-slate-600">
                  {formatDateTime(booking.checkOutTime)}
                </td>
                <td className="px-3 py-3">
                  {booking.status === "checked-out" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                      Checked Out
                    </span>
                  ) : overdue ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      Overdue
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Stayed In
                    </span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    {booking.status === "checked-in" ? (
                      <button
                        type="button"
                        onClick={() => onCheckout(booking)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        <IconLogout width={14} height={14} />
                        Check out
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => onEdit(booking)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <IconEdit width={14} height={14} />
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
