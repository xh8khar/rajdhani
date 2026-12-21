"use client";

import type { Booking } from "@/lib/types";
import { formatCurrency, formatDateTime, isOverdue } from "@/lib/utils";
import { IconBed, IconEdit, IconLogout } from "./icons";

interface BookingsTableProps {
  bookings: Booking[];
  onEdit: (booking: Booking) => void;
  onCheckout: (booking: Booking) => void;
}

function StatusBadge({ booking }: { booking: Booking }) {
  if (booking.status === "checked-out") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Checked Out
      </span>
    );
  }
  if (isOverdue(booking)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Overdue
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Stayed In
    </span>
  );
}

function RowActions({
  booking,
  onEdit,
  onCheckout,
  block = false,
}: {
  booking: Booking;
  onEdit: (booking: Booking) => void;
  onCheckout: (booking: Booking) => void;
  block?: boolean;
}) {
  return (
    <div className={`flex items-center gap-1.5 ${block ? "" : "justify-end"}`}>
      {booking.status === "checked-in" ? (
        <button
          type="button"
          onClick={() => onCheckout(booking)}
          className={`inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 ${block ? "flex-1" : ""}`}
        >
          <IconLogout width={14} height={14} />
          Check out
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => onEdit(booking)}
        className={`inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 ${block ? "flex-1" : ""}`}
      >
        <IconEdit width={14} height={14} />
        Edit
      </button>
    </div>
  );
}

export default function BookingsTable({
  bookings,
  onEdit,
  onCheckout,
}: BookingsTableProps) {
  if (bookings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-12 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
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
    <>
      {/* Mobile card list */}
      <div className="space-y-2.5 md:hidden">
        {bookings.map((booking) => (
          <article
            key={booking.id}
            className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 px-2 text-xs font-bold text-white">
                  {booking.roomNumber}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {booking.customerName}
                  </p>
                  {booking.companion ? (
                    <p className="truncate text-xs text-slate-500">
                      Companion: {booking.companion}
                    </p>
                  ) : null}
                </div>
              </div>
              <StatusBadge booking={booking} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Room Charge
                </dt>
                <dd className="font-semibold text-slate-800">
                  {formatCurrency(booking.roomCharge)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Relation
                </dt>
                <dd className="truncate text-slate-700">
                  {booking.relation || "—"}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Phone
                </dt>
                <dd className="truncate text-slate-700">
                  {booking.phoneNumber}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  ID Number
                </dt>
                <dd className="truncate text-slate-700">
                  {booking.idNumber}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Check-In
                </dt>
                <dd className="text-slate-700">
                  {formatDateTime(booking.checkInTime)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Check-Out
                </dt>
                <dd className="text-slate-700">
                  {formatDateTime(booking.checkOutTime)}
                </dd>
              </div>
            </dl>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <RowActions
                booking={booking}
                onEdit={onEdit}
                onCheckout={onCheckout}
                block
              />
            </div>
          </article>
        ))}
      </div>

      {/* Desktop table */}
      <div className="thin-scroll hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1080px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2.5 font-semibold">Room</th>
              <th className="px-3 py-2.5 font-semibold">Guest</th>
              <th className="px-3 py-2.5 font-semibold">Relation</th>
              <th className="px-3 py-2.5 font-semibold">ID Number</th>
              <th className="px-3 py-2.5 font-semibold">Phone</th>
              <th className="px-3 py-2.5 font-semibold">Charge</th>
              <th className="px-3 py-2.5 font-semibold">Check-In</th>
              <th className="px-3 py-2.5 font-semibold">Check-Out</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
              <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((booking) => (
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
                  <StatusBadge booking={booking} />
                </td>
                <td className="px-3 py-3">
                  <RowActions
                    booking={booking}
                    onEdit={onEdit}
                    onCheckout={onCheckout}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
