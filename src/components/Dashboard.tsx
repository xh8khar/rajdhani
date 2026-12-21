"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Booking, BookingMutationResult, RoomInfo } from "@/lib/types";
import { dateKey, errorMessage, formatCurrency, todayKey } from "@/lib/utils";
import BookingFormModal from "./BookingFormModal";
import BookingsTable from "./BookingsTable";
import EditBookingModal from "./EditBookingModal";
import Modal from "./Modal";
import RoomGrid from "./RoomGrid";
import StatsCards, { type Stat } from "./StatsCards";
import {
  IconAlert,
  IconBed,
  IconBuilding,
  IconCalendar,
  IconCheckCircle,
  IconLogout,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconUsers,
} from "./icons";

interface DashboardProps {
  hotelName: string;
}

type StatusFilter = "all" | "checked-in" | "checked-out";

interface Toast {
  type: "success" | "error";
  message: string;
}

function mergeBooking(list: Booking[], booking: Booking): Booking[] {
  const exists = list.some((item) => item.id === booking.id);
  const next = exists
    ? list.map((item) => (item.id === booking.id ? booking : item))
    : [...list, booking];
  return next.sort(
    (a, b) => new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime(),
  );
}

export default function Dashboard({ hotelName }: DashboardProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [storage, setStorage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editBooking, setEditBooking] = useState<Booking | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<Booking | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);

  const [toast, setToast] = useState<Toast | null>(null);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const tableRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [bookingsResponse, roomsResponse] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/rooms", { cache: "no-store" }),
      ]);
      const bookingsJson = await bookingsResponse.json().catch(() => ({}));
      const roomsJson = await roomsResponse.json().catch(() => ({}));
      if (!bookingsResponse.ok) {
        throw new Error(
          (bookingsJson as { error?: string }).error ||
            `Failed to load hotel data (${bookingsResponse.status}).`,
        );
      }
      if (!roomsResponse.ok) {
        throw new Error(
          (roomsJson as { error?: string }).error ||
            `Failed to load room status (${roomsResponse.status}).`,
        );
      }
      setBookings((bookingsJson.bookings ?? []) as Booking[]);
      setRooms((roomsJson.rooms ?? []) as RoomInfo[]);
      setStorage(bookingsJson.storage ?? null);
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(), 30000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timeout);
  }, [toast]);

  const stats = useMemo<Stat[]>(() => {
    const today = todayKey();
    const occupied = rooms.filter((room) => room.occupied).length;
    const available = rooms.length - occupied;
    const overdue = rooms.filter((room) => room.overdue).length;
    const checkInsToday = bookings.filter(
      (booking) => dateKey(booking.checkInTime) === today,
    ).length;
    const checkOutsToday = bookings.filter(
      (booking) =>
        booking.status === "checked-out" &&
        dateKey(booking.checkOutTime) === today,
    ).length;
    const incomeToday = bookings
      .filter((booking) => dateKey(booking.checkInTime) === today)
      .reduce((sum, booking) => sum + (Number(booking.roomCharge) || 0), 0);
    return [
      {
        label: "Total Rooms",
        value: rooms.length,
        icon: <IconBed width={20} height={20} />,
        tone: "indigo",
      },
      {
        label: "Occupied",
        value: occupied,
        icon: <IconUsers width={20} height={20} />,
        tone: "rose",
      },
      {
        label: "Available",
        value: available,
        icon: <IconCheckCircle width={20} height={20} />,
        tone: "emerald",
      },
      {
        label: "Check-ins Today",
        value: checkInsToday,
        icon: <IconCalendar width={20} height={20} />,
        tone: "sky",
      },
      {
        label: "Check-outs Today",
        value: checkOutsToday,
        icon: <IconLogout width={20} height={20} />,
        tone: "slate",
      },
      {
        label: "Overdue",
        value: overdue,
        icon: <IconAlert width={20} height={20} />,
        tone: "amber",
      },
      {
        label: "Today's Income",
        value: formatCurrency(incomeToday),
        icon: <IconBuilding width={20} height={20} />,
        tone: "emerald",
      },
    ];
  }, [bookings, rooms]);

  const occupancy = useMemo(() => {
    const occupied = rooms.filter((room) => room.occupied).length;
    return rooms.length > 0 ? Math.round((occupied / rooms.length) * 100) : 0;
  }, [rooms]);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    [],
  );

  const filteredBookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (dateFilter && dateKey(booking.checkInTime) !== dateFilter) {
        return false;
      }
      if (statusFilter !== "all" && booking.status !== statusFilter) {
        return false;
      }
      if (query) {
        const haystack = [
          booking.customerName,
          booking.roomNumber,
          booking.idNumber,
          booking.phoneNumber,
          booking.relation,
          booking.companion,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [bookings, search, dateFilter, statusFilter]);

  const hasFilters =
    search.trim() !== "" || dateFilter !== "" || statusFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setDateFilter("");
    setStatusFilter("all");
  };

  const handleSelectRoom = (roomNumber: string) => {
    setSearch(roomNumber);
    setDateFilter("");
    setStatusFilter("all");
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCreated = (result: BookingMutationResult) => {
    const booking = result.booking;
    setFormOpen(false);
    setBookings((previous) => mergeBooking(previous, booking));
    setRooms(result.rooms);
    setToast({
      type: "success",
      message: `Checked in ${booking.customerName} to room ${booking.roomNumber}.`,
    });
  };

  const handleUpdated = (result: BookingMutationResult) => {
    const booking = result.booking;
    setEditBooking(null);
    setBookings((previous) => mergeBooking(previous, booking));
    setRooms(result.rooms);
    setToast({
      type: "success",
      message: `Booking for room ${booking.roomNumber} updated.`,
    });
  };

  const confirmCheckout = async () => {
    if (!pendingCheckout) return;
    setCheckingOut(true);
    try {
      const response = await fetch(`/api/bookings/${pendingCheckout.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check-out" }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Check-out failed");
      const result = json as BookingMutationResult;
      setBookings((previous) => mergeBooking(previous, result.booking));
      setRooms(result.rooms);
      setToast({
        type: "success",
        message: `Room ${pendingCheckout.roomNumber} is now available.`,
      });
      setPendingCheckout(null);
    } catch (checkoutError) {
      setToast({ type: "error", message: errorMessage(checkoutError) });
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-sm sm:h-10 sm:w-10">
              <IconBuilding width={20} height={20} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold leading-tight tracking-tight text-slate-900 sm:text-lg">
                {hotelName}
              </h1>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                {todayLabel}
                <span className="hidden sm:inline"> · Front Desk</span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => load(true)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
              aria-label="Refresh data"
              title="Refresh"
            >
              <IconRefresh
                width={18}
                height={18}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.98] sm:px-4"
            >
              <IconPlus width={18} height={18} />
              <span className="hidden sm:inline">New Check-In</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 shadow-sm sm:px-4 sm:py-3">
            <IconAlert className="mt-0.5 shrink-0" width={18} height={18} />
            <div className="min-w-0">
              <p className="font-semibold">Could not load data</p>
              <p className="mt-0.5 break-words text-xs sm:text-sm">{error}</p>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-20 shadow-sm">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
            <p className="text-sm text-slate-500">Loading hotel data…</p>
          </div>
        ) : (
          <>
            <StatsCards stats={stats} />

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Room Availability
                    </h2>
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
                      {occupancy}% occupied
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Live status of every room. Tap a room to filter its bookings.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    Occupied
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Overdue
                  </span>
                </div>
              </div>
              <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-500"
                  style={{ width: `${occupancy}%` }}
                />
              </div>
              <RoomGrid rooms={rooms} onSelectRoom={handleSelectRoom} />
            </section>

            <section
              ref={tableRef}
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="mb-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Bookings
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Date-wise records. Data is only added or modified — never
                      deleted.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="relative w-full sm:w-64">
                    <IconSearch
                      width={16}
                      height={16}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search guest, room, phone…"
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:py-1.5"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                    <input
                      type="date"
                      value={dateFilter}
                      onChange={(event) => setDateFilter(event.target.value)}
                      aria-label="Filter by check-in date"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:w-auto sm:py-1.5"
                    />
                    <select
                      value={statusFilter}
                      onChange={(event) =>
                        setStatusFilter(event.target.value as StatusFilter)
                      }
                      aria-label="Filter by status"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:w-auto sm:py-1.5"
                    >
                      <option value="all">All status</option>
                      <option value="checked-in">Stayed In</option>
                      <option value="checked-out">Checked Out</option>
                    </select>
                  </div>
                  {hasFilters ? (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="self-start rounded-lg px-2 py-1.5 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 sm:self-auto"
                    >
                      Clear filters
                    </button>
                  ) : null}
                </div>
              </div>

              <BookingsTable
                bookings={filteredBookings}
                onEdit={setEditBooking}
                onCheckout={setPendingCheckout}
              />

              <p className="mt-3 text-xs text-slate-400">
                Showing {filteredBookings.length} of {bookings.length} records
                {storage ? ` · Storage: ${storage === "github" ? "GitHub (append-only)" : "local file (dev)"}` : ""}
              </p>
            </section>
          </>
        )}
      </main>

      <BookingFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={handleCreated}
        rooms={rooms}
      />

      <EditBookingModal
        booking={editBooking}
        onClose={() => setEditBooking(null)}
        onSuccess={handleUpdated}
      />

      <Modal
        open={Boolean(pendingCheckout)}
        onClose={() => {
          if (!checkingOut) setPendingCheckout(null);
        }}
        title="Confirm Check-Out"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPendingCheckout(null)}
              disabled={checkingOut}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmCheckout}
              disabled={checkingOut}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checkingOut ? "Checking out…" : "Confirm Check-Out"}
            </button>
          </>
        }
      >
        {pendingCheckout ? (
          <p className="text-sm leading-relaxed text-slate-600">
            Check out{" "}
            <span className="font-semibold text-slate-900">
              {pendingCheckout.customerName}
            </span>{" "}
            from room{" "}
            <span className="font-semibold text-slate-900">
              {pendingCheckout.roomNumber}
            </span>
            ? The room will become available immediately. The record is kept in
            history and never deleted.
          </p>
        ) : null}
      </Modal>

      {toast ? (
        <div
          className={`animate-fade-in fixed bottom-5 right-5 z-[60] flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
            toast.type === "success" ? "bg-emerald-600" : "bg-rose-600"
          }`}
        >
          {toast.type === "success" ? (
            <IconCheckCircle className="mt-0.5 shrink-0" width={16} height={16} />
          ) : (
            <IconAlert className="mt-0.5 shrink-0" width={16} height={16} />
          )}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}
